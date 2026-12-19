import { execFileSync, spawn } from "node:child_process";
import {
	cpSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	statSync,
	writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Trace, TraceEvent } from "@workspace/trace";
import { testedOn } from "@workspace/trace/check";
import {
	errorText,
	lockedTools,
	parseSetup,
	parseSummary,
	platformOf,
	type Timed,
} from "./setup-output.ts";

// Plays a fresh clone of the Demo on a laptop whose own Node.js and pnpm are not the ones the Demo
// pins, with an empty tool store: 1. `turbo run build` stops before running anything, 2. `turbo setup
// --plan` reads turbo.lock, 3. `turbo setup` installs the pinned tools, then the dependencies,
// 4. `turbo run build` passes on the pinned tools, 5. a second clone, sharing the same tool store,
// runs `turbo setup` and reuses the tools. Downloads are real: this needs the network.
// Usage: node record.ts [output file], defaults to reference-trace.json.
const out = process.argv[2] ?? "reference-trace.json";
const turbo = createRequire(import.meta.url).resolve("turbo/bin/turbo");
const platform = platformOf(process.platform, process.arch);

/** A fresh clone of the Demo: a git repository with no tools, no dependencies and no outputs. */
function clone(name: string) {
	const dir = mkdtempSync(join(tmpdir(), `right-tools-${name}-`));
	const skip = /(^|\/)(node_modules|\.turbo|dist)(\/|$)/;
	cpSync(join(import.meta.dirname, "demo"), dir, {
		recursive: true,
		filter: (src) => !skip.test(src),
	});
	const git = (...args: string[]) =>
		execFileSync(
			"git",
			[
				"-c",
				"user.name=Demo",
				"-c",
				"user.email=demo@example.com",
				"-c",
				"commit.gpgsign=false",
			].concat(args),
			{ cwd: dir, stdio: "ignore" },
		);
	git("init", "--initial-branch=main");
	git("add", "--all");
	git("commit", "--message=Demo");

	return dir;
}

// Colour codes, should a turbo version ignore NO_COLOR: ESC [ … m. Built from a string so the
// regex has no literal control character.
const ANSI = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, "g");

/** Runs one turbo command in `dir`; returns its exit code and every output line, timed from its start. */
async function turboIn(dir: string, args: string[], env: NodeJS.ProcessEnv) {
	const start = Date.now();
	const child = spawn(process.execPath, [turbo, ...args], { cwd: dir, env });
	const lines: Timed[] = [];
	let pending = "";
	const onData = (chunk: Buffer) => {
		// Strip colours, then keep whole lines only: a chunk can end mid-line.
		const text = pending + chunk.toString("utf8").replace(ANSI, "");
		const parts = text.split("\n");
		pending = parts.pop() ?? "";
		lines.push(...parts.map((line) => ({ t: Date.now() - start, text: line })));
		process.stdout.write(chunk);
	};

	child.stdout.on("data", onData);
	child.stderr.on("data", onData);
	const code = await new Promise<number | null>((resolve, reject) => {
		child.on("close", resolve);
		child.on("error", reject);
	});

	if (pending) {
		lines.push({ t: Date.now() - start, text: pending });
	}

	return { code, lines, ms: Date.now() - start };
}

/** Bytes of every file under `dir`, not following links. O(n) in files; the tool store holds a few thousand. */
function sizeOf(dir: string): number {
	return readdirSync(dir, { withFileTypes: true, recursive: true })
		.filter((entry) => entry.isFile())
		.reduce((sum, entry) => sum + statSync(join(entry.parentPath, entry.name)).size, 0);
}

/** The host's own version of a command, asked outside any repository so no pin applies. */
const hostVersion = (command: string) =>
	execFileSync(command, ["--version"], { cwd: tmpdir(), encoding: "utf8" }).trim();

const store = mkdtempSync(join(tmpdir(), "right-tools-store-"));
const env: NodeJS.ProcessEnv = {
	...process.env,
	// An empty tool store: this laptop has never set up any repository.
	TURBO_TOOL_STORE: store,
	TURBO_TELEMETRY_DISABLED: "1",
	NO_COLOR: "1",
};
// Let turbo pick the tools itself, as on a laptop that never configured it.
delete env.TURBO_SETUP_HOST_TOOLS;
const laptop = clone("laptop");
const second = clone("second");

try {
	// Asked before the clock starts: reading the laptop's own versions is not part of the story.
	const host = { node: process.version, pnpm: hostVersion("pnpm") };
	const t0 = Date.now();
	const now = () => Date.now() - t0;
	const tools = lockedTools(readFileSync(join(laptop, "turbo.lock"), "utf8"), platform);
	const events: TraceEvent[] = [
		{
			type: "clone-opened",
			t: 0,
			data: {
				host,
				pins: tools.map(({ name, file, request }) => ({ name, file, request })),
			},
		},
	];

	const stopped = await turboIn(laptop, ["run", "build"], env);

	if (stopped.code === 0) {
		throw new Error("turbo run build ran before turbo setup: the Demo no longer shows the stop");
	}

	events.push({
		type: "run-stopped",
		t: now(),
		data: {
			command: "turbo run build",
			ms: stopped.ms,
			message: errorText(stopped.lines.map((l) => l.text).join("\n")),
		},
	});

	const plan = await turboIn(laptop, ["setup", "--plan"], env);

	if (plan.code !== 0 || !plan.lines.some((l) => l.text.includes("Using versions in turbo.lock"))) {
		throw new Error("turbo setup --plan did not read turbo.lock");
	}

	events.push({
		type: "plan-read",
		t: now(),
		data: { command: "turbo setup --plan", ms: plan.ms, platform, tools },
	});

	const setupAt = now();
	const setup = await turboIn(laptop, ["setup"], env);

	if (setup.code !== 0) {
		throw new Error(`turbo setup exited with ${setup.code}`);
	}

	const first = parseSetup(setup.lines);
	events.push(
		{ type: "tools-installed", t: setupAt + first.toolsAt, data: { tools: first.tools } },
		{
			type: "deps-installed",
			t: setupAt + first.deps.at,
			data: {
				command: first.deps.command,
				ms: first.deps.ms,
				pnpm: first.deps.pnpm,
				packages: first.deps.packages,
			},
		},
		{
			type: "setup-ready",
			t: setupAt + first.ready.at,
			data: { command: "turbo setup", ms: first.ready.ms, storeBytes: sizeOf(store) },
		},
	);

	const build = await turboIn(laptop, ["run", "build", "--summarize"], env);

	if (build.code !== 0) {
		throw new Error(`turbo run build exited with ${build.code} after turbo setup`);
	}

	const runs = join(laptop, ".turbo/runs");
	const summary = parseSummary(
		readFileSync(join(runs, readdirSync(runs).sort().at(-1) ?? ""), "utf8"),
	);
	const { logFile, ...task } = summary;
	const log = readFileSync(join(laptop, logFile), "utf8").trim().split("\n").at(-1) ?? "";
	events.push({
		type: "build-passed",
		t: now(),
		data: { command: "turbo run build", ms: build.ms, ...task, log },
	});

	const againAt = now();
	const again = await turboIn(second, ["setup"], env);

	if (again.code !== 0) {
		throw new Error(`turbo setup in the second clone exited with ${again.code}`);
	}

	const reuse = parseSetup(again.lines);

	if (reuse.verb !== "Reused") {
		throw new Error(
			`The second clone's turbo setup ${reuse.verb} its tools instead of reusing them`,
		);
	}

	events.push({
		type: "tools-reused",
		t: againAt + reuse.ready.at,
		data: {
			command: "turbo setup",
			tools: reuse.tools,
			ms: reuse.ready.ms,
			depsMs: reuse.deps.ms,
			storeBytes: sizeOf(store),
		},
	});

	const trace: Trace = { testedOn: testedOn(import.meta.dirname), events };
	writeFileSync(out, `${JSON.stringify(trace, null, "\t")}\n`);
	console.log(`Wrote ${out}:`, events.map((e) => `${e.type} ${e.t}ms`).join(", "));
} finally {
	for (const dir of [laptop, second, store]) {
		rmSync(dir, { recursive: true, force: true });
	}
}
