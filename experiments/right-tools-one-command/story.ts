import type { Behind } from "@workspace/design-system/components/behind-the-scene";
import { stepIndex, type Trace, type VisualizationProps } from "@workspace/trace";
import { z } from "zod";
import experiment from "./experiment";

/** The position of the Step with this id; throws on a typo. */
export const stepAt = (id: string) => stepIndex(experiment.steps, id);

export const ms = (t: number) => `${Math.round(t)} ms`;
/** turbo prints setup times in seconds with one decimal: "Ready in 2.3s". */
export const seconds = (t: number) => `${(t / 1000).toFixed(1)}s`;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const megabytes = (bytes: number) => `${Math.round(bytes / 1_000_000)} MB`;

const tool = z.object({
	name: z.string(),
	version: z.string(),
	file: z.string(),
	request: z.string(),
	sha256: z.string(),
});

/** What each event of a recording carries, checked once: the Trace is data from `record`. */
const factsSchema = z.object({
	"clone-opened": z.object({
		host: z.object({ node: z.string(), pnpm: z.string() }),
	}),
	"run-stopped": z.object({ command: z.string(), ms: z.number(), message: z.string() }),
	"plan-read": z.object({ command: z.string(), ms: z.number(), tools: z.array(tool).min(1) }),
	"tools-installed": z.object({ tools: z.array(z.string()) }),
	"deps-installed": z.object({
		command: z.string(),
		ms: z.number(),
		pnpm: z.string(),
		packages: z.number(),
	}),
	"setup-ready": z.object({ ms: z.number(), storeBytes: z.number() }),
	"build-passed": z.object({
		command: z.string(),
		ms: z.number(),
		task: z.string(),
		hash: z.string(),
		tools: z.string(),
		log: z.string(),
	}),
	"tools-reused": z.object({ tools: z.array(z.string()), ms: z.number(), depsMs: z.number() }),
});

export type Facts = z.infer<typeof factsSchema>;
export type LockedTool = z.infer<typeof tool>;

/** The data of the first event of each type, parsed. Throws if a type is missing or changed shape. O(n) in events. */
export function factsOf(trace: Trace): Facts {
	const first = new Map<string, unknown>();

	for (const e of trace.events) {
		if (!first.has(e.type)) {
			first.set(e.type, e.data);
		}
	}

	return factsSchema.parse(Object.fromEntries(first));
}

/** One line of the lane's screen: what the command printed, as turbo prints it. */
export type Line = { text: string; kind: "command" | "error" | "tools" | "deps" | "out" | "ok" };

/** Where the bowler stands: on the lane's approach, or at the shoe counter. */
export type Spot = "lane" | "counter";

/**
 * The bowling alley at one Step, read from the Trace: every drawing of the alley tells this.
 * A bowler in street shoes (the laptop's own tools) is stopped at the lane, gets the exact pairs on
 * the booking ticket (turbo.lock) from the shoe counter (turbo setup), takes the balls the booking
 * lists (dependencies), bowls, and the next lane's bowler is served from the same cubbies.
 */
export function story({ trace, step, vocabulary }: VisualizationProps) {
	const facts = factsOf(trace);
	const stage = step.index;
	const now = trace.events[step.at]?.t ?? 0;
	const from = (id: string) => stage >= stepAt(id);
	const tools = facts["plan-read"].tools;
	const node = tools.find((t) => t.name === "node") ?? tools[0];
	const host = facts["clone-opened"].host;
	const deps = facts["deps-installed"];
	const ready = facts["setup-ready"];
	const build = facts["build-passed"];
	const reused = facts["tools-reused"];
	const atCounter = from("lock") && !from("build");

	return {
		stage,
		host,
		tools,
		// The bowler stands at the counter while setup runs, and walks back to the lane to bowl.
		spot: (atCounter ? "counter" : "lane") as Spot,
		// Street shoes until the counter hands over the locked pairs.
		shoes: from("tools") ? ("tools" as const) : ("host" as const),
		stopped: stage === stepAt("stopped"),
		ticketShown: from("lock"),
		cubbiesFilled: from("tools"),
		balls: from("deps") ? Math.min(deps.packages, 6) : 0,
		// Setup's own times exist once it printed Ready: the legend shows them from then on.
		setUp: from("deps"),
		bowled: from("build"),
		// The Node.js the build script itself printed, as the lane's screen shows it.
		builtWith: /node (\S+)/.exec(build.log)?.[1] ?? "",
		nextLane: from("shared"),
		screen: screen(facts, stage),
		times: {
			stop: facts["run-stopped"].ms,
			ready: ready.ms,
			deps: deps.ms,
			build: build.ms,
			reuse: reused.ms,
		},
		behind: behindOf(facts, node),
		// Time since the clone was opened: one story, one clock.
		readout: `${vocabulary[trace.events[step.at]?.type ?? ""] ?? ""} · ${ms(now)}`,
	};
}

/** What the lane's screen shows at a Step: the command of that moment and what it printed. */
function screen(facts: Facts, stage: number): Line[] {
	const { host } = facts["clone-opened"];
	const tools = facts["plan-read"].tools;
	const installed = facts["tools-installed"].tools.join(", ");
	const deps = facts["deps-installed"];
	const build = facts["build-passed"];
	const reused = facts["tools-reused"];
	const prefix = `${build.task.replace("#", ":")}:`;
	const byStep: Record<string, Line[]> = {
		"fresh-clone": [
			{ text: "$ node --version", kind: "command" },
			{ text: host.node, kind: "out" },
			{ text: "$ pnpm --version", kind: "command" },
			{ text: host.pnpm, kind: "out" },
		],
		stopped: [
			{ text: `$ ${facts["run-stopped"].command}`, kind: "command" },
			{ text: `x ${facts["run-stopped"].message}`, kind: "error" },
		],
		lock: [
			{ text: `$ ${facts["plan-read"].command}`, kind: "command" },
			{ text: "Using versions in turbo.lock:", kind: "out" },
			...tools.flatMap((t): Line[] => [
				{ text: `  ${t.name} ${t.version}`, kind: "tools" },
				{ text: `    Declaration: ${t.file} (${t.request})`, kind: "out" },
				{ text: `    SHA-256: ${t.sha256}`, kind: "out" },
			]),
		],
		tools: [
			{ text: "$ turbo setup", kind: "command" },
			{ text: `✓ Installed  ${installed}`, kind: "tools" },
		],
		deps: [
			{ text: "$ turbo setup", kind: "command" },
			{ text: `✓ Installed  ${installed}`, kind: "tools" },
			{ text: `✓ ${deps.command}  ${seconds(deps.ms)}`, kind: "deps" },
			{ text: `✓ Ready in ${seconds(facts["setup-ready"].ms)}`, kind: "ok" },
		],
		build: [
			{ text: `$ ${build.command}`, kind: "command" },
			{ text: `${prefix} cache miss, executing ${build.hash}`, kind: "out" },
			{ text: `${prefix} ${build.log}`, kind: "tools" },
		],
		shared: [
			{ text: "$ turbo setup   # in the second clone", kind: "command" },
			{ text: `✓ Reused  ${reused.tools.join(", ")}`, kind: "tools" },
			{ text: `✓ ${deps.command}  ${seconds(reused.depsMs)}`, kind: "deps" },
			{ text: `✓ Ready in ${seconds(reused.ms)}`, kind: "ok" },
		],
	};

	return byStep[experiment.steps[stage]?.id ?? ""] ?? [];
}

/** The Analogy, made visible: `from` is the Step where each part first matters. */
function behindOf(facts: Facts, node: LockedTool | undefined): Behind[] {
	const { host } = facts["clone-opened"];

	return [
		{
			scene: "Street shoes",
			real: "the laptop's own tools",
			value: `${host.node} · ${host.pnpm}`,
			from: stepAt("fresh-clone"),
		},
		{
			scene: "The lane attendant",
			real: "turbo run's setup check",
			value: `stopped in ${ms(facts["run-stopped"].ms)}`,
			from: stepAt("stopped"),
		},
		{
			scene: "The booking ticket",
			real: "turbo.lock",
			value: node ? `node ${node.request} → ${node.version}` : "",
			from: stepAt("lock"),
		},
		{
			scene: "The barcode on each pair",
			real: "the SHA-256 digest",
			value: node ? `${node.sha256.slice(0, 8)}…` : "",
			from: stepAt("lock"),
		},
		{
			scene: "The wall of cubbies",
			real: "the tool store",
			value: megabytes(facts["setup-ready"].storeBytes),
			from: stepAt("tools"),
		},
		{
			scene: "The ball rack",
			real: "pnpm install --frozen-lockfile",
			value: `${plural(facts["deps-installed"].packages, "package")}, ${ms(facts["deps-installed"].ms)}`,
			from: stepAt("deps"),
		},
		{
			scene: "The first roll",
			real: "turbo run build",
			value: ms(facts["build-passed"].ms),
			from: stepAt("build"),
		},
		{
			scene: "The next lane",
			real: "a second clone's turbo setup",
			value: `Ready in ${seconds(facts["tools-reused"].ms)}`,
			from: stepAt("shared"),
		},
	];
}
