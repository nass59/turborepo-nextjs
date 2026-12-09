import { spawn } from "node:child_process";
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Trace } from "@workspace/trace";

// Runs `turbo run build` on the Demo three times and turns each Run Summary into Trace events:
// 1. a cold build on "your laptop", 2. the same build again (local cache), 3. a fresh copy with no
// local cache, as a CI machine would have (remote cache). The remote cache is a small server below
// that speaks Turborepo's Remote Cache API, the same API Vercel Remote Cache serves.
// Usage: node record.ts [output file], defaults to reference-trace.json.
const out = process.argv[2] ?? "reference-trace.json";
const turbo = createRequire(import.meta.url).resolve("turbo/bin/turbo");
type Event = Trace["events"][number];
const events: Event[] = [];
// Set once when the first run starts; every event's `t` is measured from it.
let t0 = 0;
const now = () => Date.now() - t0;

/** A minimal Remote Cache: artifacts kept in memory by hash, with the duration turbo reports. */
function remoteCache() {
	const artifacts = new Map<string, { body: Buffer; duration: string }>();

	return createServer(async (req, res) => {
		const chunks: Buffer[] = [];

		for await (const chunk of req) {
			// An HTTP request body without an encoding yields Buffers.
			chunks.push(chunk as Buffer);
		}

		const hash = /^\/v8\/artifacts\/([0-9a-f]+)$/.exec(
			new URL(req.url ?? "", "http://x").pathname,
		)?.[1];

		if (!hash) {
			res.writeHead(200, { "content-type": "application/json" });

			return res.end(req.url?.startsWith("/v8/artifacts/status") ? '{"status":"enabled"}' : "{}");
		}

		if (req.method === "PUT") {
			const body = Buffer.concat(chunks);
			artifacts.set(hash, { body, duration: String(req.headers["x-artifact-duration"] ?? 0) });
			events.push({ type: "artifact-uploaded", t: now(), data: { hash, bytes: body.length } });
			res.writeHead(202, { "content-type": "application/json" });

			return res.end('{"urls":[]}');
		}

		const artifact = artifacts.get(hash);

		if (!artifact) {
			res.writeHead(404);

			return res.end();
		}

		res.writeHead(200, {
			"content-type": "application/octet-stream",
			"content-length": artifact.body.length,
			"x-artifact-duration": artifact.duration,
		});
		res.end(req.method === "HEAD" ? undefined : artifact.body);
	});
}

/** A fresh copy of the Demo, with no cache and no build outputs. */
function checkout() {
	const dir = mkdtempSync(join(tmpdir(), "the-0-2-s-build-"));
	const skip = /(^|\/)(node_modules|\.turbo|dist)(\/|$)/;
	cpSync(join(import.meta.dirname, "demo"), dir, {
		recursive: true,
		filter: (src) => !skip.test(src),
	});

	return dir;
}

type Summary = {
	execution: { startTime: number; endTime: number; cached: number; attempted: number };
	tasks: {
		taskId: string;
		hash: string;
		logFile: string;
		cache: { status: "HIT" | "MISS"; source?: "LOCAL" | "REMOTE"; timeSaved: number };
		execution: { startTime: number; endTime: number };
	}[];
};

async function build(dir: string, run: number, machine: string, api: string) {
	const start = now();
	events.push({
		type: "run-started",
		t: start,
		data: { run, machine, command: "turbo run build" },
	});
	const child = spawn(process.execPath, [turbo, "run", "build", "--summarize"], {
		cwd: dir,
		stdio: "inherit",
		env: {
			...process.env,
			TURBO_API: api,
			TURBO_TEAM: "demo",
			TURBO_TOKEN: "demo",
			TURBO_TELEMETRY_DISABLED: "1",
		},
	});
	const code = await new Promise((resolve) => child.on("exit", resolve));
	const end = now();

	if (code !== 0) {
		throw new Error(`turbo run build exited with ${code}`);
	}

	const runs = join(dir, ".turbo/runs");
	const file = readdirSync(runs).sort().at(-1) ?? "";
	const summary: Summary = JSON.parse(readFileSync(join(runs, file), "utf8"));
	rmSync(runs, { recursive: true });

	for (const task of summary.tasks) {
		const { status, source } = task.cache;
		const type =
			status === "MISS"
				? "cache-miss"
				: source === "REMOTE"
					? "cache-hit-remote"
					: "cache-hit-local";
		const log = readFileSync(join(dir, task.logFile), "utf8").trim().split("\n").at(-1) ?? "";
		events.push({
			type,
			t: task.execution.startTime - t0,
			data: {
				task: task.taskId,
				hash: task.hash,
				ms: task.execution.endTime - task.execution.startTime,
				saved: task.cache.timeSaved,
				log,
			},
		});
	}

	const { cached, attempted } = summary.execution;
	events.push({
		type: cached === attempted ? "full-turbo" : "run-finished",
		t: end,
		data: { run, machine, ms: end - start, cached, attempted },
	});
}

const server = remoteCache().listen(0);
await new Promise((resolve) => server.once("listening", resolve));
// A server listening on a TCP port reports an AddressInfo; only a pipe reports a string.
const api = `http://localhost:${(server.address() as AddressInfo).port}`;
const laptop = checkout();
const ci = checkout();

try {
	t0 = Date.now();
	await build(laptop, 1, "laptop", api);
	await build(laptop, 2, "laptop", api);
	await build(ci, 3, "ci", api);
	const trace: Trace = { events: events.sort((a, b) => a.t - b.t) };
	writeFileSync(out, `${JSON.stringify(trace, null, "\t")}\n`);
	console.log(`Wrote ${out}:`, trace.events.map((e) => `${e.type} ${e.t}ms`).join(", "));
} finally {
	server.close();

	for (const dir of [laptop, ci]) {
		rmSync(dir, { recursive: true, force: true });
	}
}
