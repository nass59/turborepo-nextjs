// Pure helpers for record.ts: reading what `turbo setup` and `turbo run` leave behind, and failing
// loudly when turbo changes a shape the Trace is made from.
import { z } from "zod";

/** The parts of `turbo.lock` the Trace shows: each tool's exact version, what asked for it, and its download. */
const lockSchema = z.object({
	tools: z.record(
		z.string(),
		z.object({
			version: z.string(),
			declarations: z.array(z.object({ file: z.string(), request: z.string() })).min(1),
			installation: z.object({
				artifacts: z.record(
					z.string(),
					z.record(z.string(), z.object({ url: z.string(), sha256: z.string() })),
				),
			}),
		}),
	),
});

/** One pinned tool, as `turbo.lock` records it for the recording machine. */
export type LockedTool = {
	name: string;
	version: string;
	file: string;
	request: string;
	url: string;
	sha256: string;
	platforms: number;
};

/**
 * Every tool in `turbo.lock`, with the download for `platform` (like "linux-x64-gnu"), or the one
 * download a tool shares across platforms ("any"). Throws if the lock has neither. O(n) in tools.
 */
export function lockedTools(text: string, platform: string): LockedTool[] {
	const lock = lockSchema.parse(JSON.parse(text));

	return Object.entries(lock.tools).map(([name, tool]) => {
		const { artifacts } = tool.installation;
		const kinds = artifacts[platform] ?? artifacts.any;
		const download = kinds ? Object.values(kinds)[0] : undefined;
		// `min(1)` above: every tool has a first declaration.
		const declaration = tool.declarations[0] as { file: string; request: string };

		if (!download) {
			throw new Error(`turbo.lock has no download of ${name} for ${platform}`);
		}

		return {
			name,
			version: tool.version,
			file: declaration.file,
			request: declaration.request,
			url: download.url,
			sha256: download.sha256,
			platforms: Object.keys(artifacts).length,
		};
	});
}

/** turbo's name for this machine's platform in `turbo.lock`, like "linux-x64-gnu" or "macos-arm64". */
export function platformOf(os: string, arch: string): string {
	const name = { darwin: "macos", linux: "linux", win32: "windows" }[os];

	if (!name) {
		throw new Error(`turbo setup does not support ${os}`);
	}

	return `${name}-${arch}${name === "linux" ? "-gnu" : ""}`;
}

/** One line `turbo setup` printed, with when it arrived, in ms from the command's start. */
export type Timed = { t: number; text: string };

/** What one `turbo setup` reported, line by line. */
export type SetupReport = {
	/** "Installed" on an empty tool store, "Reused" when another repository already installed them. */
	verb: "Installed" | "Reused";
	tools: string[];
	toolsAt: number;
	deps: { command: string; ms: number; at: number; pnpm: string; packages: number };
	ready: { ms: number; at: number };
};

const TOOLS = /^✓ (Installed|Reused)\s+(.+)$/;
const DEPS = /^✓ (pnpm install .+?)\s+([\d.]+)s$/;
const PNPM_DONE = /^pnpm │ Done in .* using pnpm v(\S+)$/;
const PACKAGES = /^pnpm │ Packages: \+(\d+)$/;
const READY = /^✓ Ready in ([\d.]+)s$/;

/** Reads `turbo setup`'s output. Throws on a missing line, so a changed format fails the recording. O(n) in lines. */
export function parseSetup(lines: Timed[]): SetupReport {
	const find = (re: RegExp) => {
		const line = lines.find((l) => re.test(l.text.trim()));
		const match = line ? re.exec(line.text.trim()) : null;

		if (!line || !match) {
			throw new Error(`turbo setup printed no line like ${re}`);
		}

		return { at: line.t, match };
	};

	const tools = find(TOOLS);
	const deps = find(DEPS);
	const pnpm = find(PNPM_DONE);
	const packages = find(PACKAGES);
	const ready = find(READY);
	const seconds = (s: string | undefined) => Math.round(Number(s) * 1000);

	return {
		// The regex allows only these two words.
		verb: tools.match[1] as SetupReport["verb"],
		tools: (tools.match[2] ?? "").split(",").map((t) => t.trim()),
		toolsAt: tools.at,
		deps: {
			command: deps.match[1] ?? "",
			ms: seconds(deps.match[2]),
			at: deps.at,
			pnpm: pnpm.match[1] ?? "",
			packages: Number(packages.match[1]),
		},
		ready: { ms: seconds(ready.match[1]), at: ready.at },
	};
}

/**
 * turbo's error, as one sentence: its diagnostic box ("  x message", "  | more") joined into one line.
 * O(n) in characters.
 */
export function errorText(output: string): string {
	return output
		.split("\n")
		.map((line) => line.replace(/^\s*(x|\|)\s?/, "").trim())
		.filter(Boolean)
		.join(" ");
}

/** The parts of a Run Summary (`turbo run --summarize`) the Trace is made from. */
const summarySchema = z.object({
	globalCacheInputs: z.object({ rootKey: z.string() }),
	tasks: z
		.array(
			z.object({
				taskId: z.string(),
				hash: z.string(),
				logFile: z.string(),
				execution: z.object({ startTime: z.number(), endTime: z.number(), exitCode: z.number() }),
			}),
		)
		.min(1),
});

/** The one build task of a run, and the digest of the managed tools turbo hashed into every task. */
export function parseSummary(text: string) {
	const summary = summarySchema.parse(JSON.parse(text));
	// `min(1)` above: a run that built something has a first task.
	const task = summary.tasks[0] as z.infer<typeof summarySchema>["tasks"][number];
	const tools = /turborepo\.setup\.execution\.v1:([0-9a-f]+)/.exec(
		summary.globalCacheInputs.rootKey,
	)?.[1];

	if (!tools) {
		throw new Error("The Run Summary's global hash names no managed tools: is turbo.lock in use?");
	}

	return {
		task: task.taskId,
		hash: task.hash,
		logFile: task.logFile,
		taskMs: task.execution.endTime - task.execution.startTime,
		tools,
	};
}
