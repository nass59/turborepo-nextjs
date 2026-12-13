import { spawn } from "node:child_process";
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Trace, TraceEvent } from "@workspace/trace";
import { testedOn } from "@workspace/trace/check";
import { parseSummary, summaryEvents } from "./summary.ts";

// Runs `turbo run build` on the Demo three times and turns each Run Summary into Trace events:
// 1. a cold build on "your laptop", 2. the same build again (local cache), 3. a fresh copy with no
// local cache, as a CI machine would have (remote cache). The remote cache is a small server below
// that speaks Turborepo's Remote Cache API, the same API Vercel Remote Cache serves.
// Usage: node record.ts [output file], defaults to reference-trace.json.
const out = process.argv[2] ?? "reference-trace.json";
const turbo = createRequire(import.meta.url).resolve("turbo/bin/turbo");

/** A minimal Remote Cache: artifacts kept in memory by hash, with the duration turbo reports. */
function remoteCache(onUpload: (hash: string, bytes: number) => void) {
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
			onUpload(hash, body.length);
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

/** Runs `turbo run build` once in `dir` and returns its Trace events, timed from `t0`. */
async function build(
	dir: string,
	run: { n: number; machine: string; t0: number },
	api: string,
): Promise<TraceEvent[]> {
	const now = () => Date.now() - run.t0;
	const start = now();
	const started = {
		type: "run-started",
		t: start,
		data: { run: run.n, machine: run.machine, command: "turbo run build" },
	};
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
	const code = await new Promise((resolve, reject) => {
		child.on("exit", resolve);
		child.on("error", reject);
	});
	const end = now();

	if (code !== 0) {
		throw new Error(`turbo run build exited with ${code}`);
	}

	const runs = join(dir, ".turbo/runs");
	const file = readdirSync(runs).sort().at(-1) ?? "";
	const summary = parseSummary(readFileSync(join(runs, file), "utf8"));
	rmSync(runs, { recursive: true });
	const logOf = (logFile: string) => readFileSync(join(dir, logFile), "utf8");

	return [started, ...summaryEvents(summary, { ...run, end, ms: end - start }, logOf)];
}

const uploads: TraceEvent[] = [];
// Uploads only happen during the builds, after t0 is set below.
const server = remoteCache((hash, bytes) =>
	uploads.push({ type: "artifact-uploaded", t: Date.now() - t0, data: { hash, bytes } }),
).listen(0);
await new Promise((resolve) => server.once("listening", resolve));
// A server listening on a TCP port reports an AddressInfo; only a pipe reports a string.
const api = `http://localhost:${(server.address() as AddressInfo).port}`;
const laptop = checkout();
const ci = checkout();
// Every event's `t` is measured from the first run's start.
const t0 = Date.now();

try {
	const events = [
		...(await build(laptop, { n: 1, machine: "laptop", t0 }, api)),
		...(await build(laptop, { n: 2, machine: "laptop", t0 }, api)),
		...(await build(ci, { n: 3, machine: "ci", t0 }, api)),
		...uploads,
	];
	// O(n log n) in events; n is about 20 per recording. Uploads land between a run's task events.
	const trace: Trace = {
		testedOn: testedOn(import.meta.dirname),
		events: events.sort((a, b) => a.t - b.t),
	};
	writeFileSync(out, `${JSON.stringify(trace, null, "\t")}\n`);
	console.log(`Wrote ${out}:`, trace.events.map((e) => `${e.type} ${e.t}ms`).join(", "));
} finally {
	server.close();

	for (const dir of [laptop, ci]) {
		rmSync(dir, { recursive: true, force: true });
	}
}
