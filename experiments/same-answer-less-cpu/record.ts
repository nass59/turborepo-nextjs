import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import { readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { basename, join } from "node:path";
import type { Trace, TraceEvent } from "@workspace/trace";
import { demoHash, testedOn } from "@workspace/trace/check";
import experiment from "./experiment.ts";
import {
	type Batch,
	cpuSaved,
	parseReport,
	parseStat,
	type Report,
	sameReport,
} from "./measure.ts";

// Builds the Demo with `next build`, serves it with `next start`, then asks the same sales report
// of route.ts and route.go: once each to compare the answers, then 200 times each while reading
// each process's CPU time from /proc. Linux only, like /proc.
// Usage: node record.ts [output file], defaults to reference-trace.json.
const out = process.argv[2] ?? "reference-trace.json";
const demo = join(import.meta.dirname, "demo");
const port = 3212;
const base = `http://localhost:${port}`;
const paths = { ts: "/api/ts/report", go: "/api/go/report" };
const REQUESTS = 200;
// The first requests pay one-off costs (JIT warm-up, lazy loading) on both sides; skip them.
const WARM_UP = 20;
const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const ticksPerSecond = Number(execFileSync("getconf", ["CLK_TCK"], { encoding: "utf8" }));
const t0 = Date.now();
const now = () => Date.now() - t0;

const stat = (pid: number) => parseStat(readFileSync(`/proc/${pid}/stat`, "utf8"), ticksPerSecond);
// The stat name stops at 15 characters; the command line has it whole.
const processName = (pid: number) =>
	basename(readFileSync(`/proc/${pid}/cmdline`, "utf8").split("\0")[0] ?? "");

/** The pid of the Go executable `next start` spawned, found among its children. O(p) in processes. */
function goChild(nodePid: number): number {
	for (const entry of readdirSync("/proc")) {
		const pid = Number(entry);

		if (!Number.isInteger(pid)) {
			continue;
		}

		const s = (() => {
			try {
				return stat(pid);
			} catch {
				return undefined; // the process exited while we listed /proc
			}
		})();

		if (s?.ppid === nodePid && s.name.startsWith("go-routes")) {
			return pid;
		}
	}

	throw new Error("next start has no go-routes child process");
}

async function get(path: string) {
	const res = await fetch(base + path);

	if (!res.ok) {
		throw new Error(`${path} answered ${res.status}`);
	}

	return res.text();
}

async function waitForServer(server: ChildProcess) {
	for (let i = 0; i < 100; i++) {
		if (server.exitCode !== null) {
			throw new Error("next start exited");
		}

		// Any answer will do, even a 404: the server is listening.
		const ok = await fetch(base).then(
			() => true,
			() => false,
		);

		if (ok) {
			return;
		}

		await new Promise((r) => setTimeout(r, 200));
	}

	throw new Error("next start did not answer");
}

/** The first answer of one route, timed, and the name of the process that computed it. */
async function answer(
	lang: "ts" | "go",
	nodePid: number,
): Promise<{ report: Report; event: TraceEvent }> {
	const start = now();
	const body = await get(paths[lang]);
	const ms = now() - start;
	const report = parseReport(body);
	// `next start` launches the Go executable on the first Go request, not before.
	const servedBy = processName(lang === "go" ? goChild(nodePid) : nodePid);
	const data = { path: paths[lang], ms, bytes: body.length, process: servedBy, ...report };

	return { report, event: { type: `${lang}-answered`, t: now(), data } };
}

/** REQUESTS requests to one route, one after another, with the CPU each process spent. */
async function batch(
	lang: "ts" | "go",
	nodePid: number,
	goPid: number,
): Promise<TraceEvent & { data: Batch }> {
	for (let i = 0; i < WARM_UP; i++) {
		await get(paths[lang]);
	}

	const [node0, go0, start] = [stat(nodePid).cpuMs, stat(goPid).cpuMs, now()];

	for (let i = 0; i < REQUESTS; i++) {
		await get(paths[lang]);
	}

	const data = {
		requests: REQUESTS,
		ms: now() - start,
		nodeCpuMs: stat(nodePid).cpuMs - node0,
		goCpuMs: stat(goPid).cpuMs - go0,
	};

	return { type: `${lang}-batch-finished`, t: now(), data };
}

/** The Go executable `next build` compiled from every route.go. */
function executable() {
	const dir = join(demo, ".next/server");
	const name = readdirSync(dir).find((f) => f.startsWith("go-routes"));

	if (!name) {
		throw new Error("next build wrote no go-routes executable");
	}

	return { name, bytes: statSync(join(dir, name)).size };
}

// A fresh build, so the Trace times the Go compile; Go's own build cache stays warm.
rmSync(join(demo, ".next"), { recursive: true, force: true });
const events: TraceEvent[] = [{ type: "build-started", t: 0, data: { command: "next build" } }];
execFileSync(process.execPath, [next, "build"], { cwd: demo, stdio: "inherit" });
events.push({ type: "go-compiled", t: now(), data: { ...executable(), buildMs: now() } });

const server = spawn(process.execPath, [next, "start", "-p", String(port)], {
	cwd: demo,
	stdio: "ignore",
});

try {
	const nodePid = server.pid;

	if (nodePid === undefined) {
		throw new Error("next start did not get a process id");
	}

	await waitForServer(server);
	events.push({ type: "server-ready", t: now(), data: { port, process: processName(nodePid) } });
	const ts = await answer("ts", nodePid);
	events.push(ts.event);
	const go = await answer("go", nodePid);
	events.push(go.event);
	const goPid = goChild(nodePid);

	if (!sameReport(ts.report, go.report)) {
		throw new Error("route.ts and route.go gave different answers");
	}

	const { orders, top } = ts.report;
	events.push({ type: "same-answer", t: now(), data: { orders, top: top.length } });
	const tsBatch = await batch("ts", nodePid, goPid);
	events.push(tsBatch);
	const goBatch = await batch("go", nodePid, goPid);
	events.push(goBatch);
	events.push({
		type: "cpu-compared",
		t: now(),
		data: {
			tsCpuMs: tsBatch.data.nodeCpuMs + tsBatch.data.goCpuMs,
			goCpuMs: goBatch.data.nodeCpuMs + goBatch.data.goCpuMs,
			saved: cpuSaved(tsBatch.data, goBatch.data),
		},
	});
	const trace: Trace = {
		testedOn: testedOn(import.meta.dirname),
		demoHash: demoHash(import.meta.dirname, experiment.code),
		events,
	};
	writeFileSync(out, `${JSON.stringify(trace, null, "\t")}\n`);
	console.log(`Wrote ${out}:`, trace.events.map((e) => `${e.type} ${e.t}ms`).join(", "));
} finally {
	server.kill();
}
