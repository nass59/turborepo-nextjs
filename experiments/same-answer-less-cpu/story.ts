import type { Behind } from "@workspace/design-system/components/behind-the-scene";
import { stepIndex, type TraceEvent, type VisualizationProps } from "@workspace/trace";
import experiment from "./experiment";

/** The position of the Step with this id; throws on a typo. */
export const stepAt = (id: string) => stepIndex(experiment.steps, id);

export const ms = (t: number) => `${Math.round(t).toLocaleString("en-US")} ms`;
const num = (e: TraceEvent | undefined, key: string) => Number(e?.data[key] ?? 0);
const str = (e: TraceEvent | undefined, key: string) => String(e?.data[key] ?? "");

/** One product line of the sales report, as both routes return it. */
export type Product = { sku: string; units: number; cents: number };

/** "$35,221.92": a report total, from cents. */
export const dollars = (cents: number) =>
	`$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** The report a route answered: its top products, read from the Trace event. */
function topOf(e: TraceEvent | undefined): Product[] {
	const top = e?.data.top;

	if (!Array.isArray(top)) {
		return [];
	}

	// record.ts checked every product with parseReport before writing the Trace.
	return top.filter(isProduct);
}

function isProduct(p: unknown): p is Product {
	return typeof p === "object" && p !== null && "sku" in p && "units" in p && "cents" in p;
}

/** CPU time a batch cost, per process. */
const batchOf = (e: TraceEvent | undefined) => ({
	requests: num(e, "requests"),
	ms: num(e, "ms"),
	node: num(e, "nodeCpuMs"),
	go: num(e, "goCpuMs"),
});

/**
 * The kitchen story at one Step, read from the Trace: every drawing of the kitchen tells this.
 * The head cook (Node.js) takes every ticket at the pass and cooks route.ts at the main stove; the
 * grill cook (the Go executable) cooks route.go. Each station's gas meter is its process's CPU time.
 */
export function story({ trace, step, vocabulary }: VisualizationProps) {
	const { events } = trace;
	// O(n) in events; n is 9 per Trace.
	const find = (type: string) => events.find((e) => e.type === type);
	const seen = (type: string) => events.findIndex((e) => e.type === type) <= step.at;
	const stage = step.index;

	const compiled = find("go-compiled");
	const tsAnswer = find("ts-answered");
	const goAnswer = find("go-answered");
	const ts = batchOf(find("ts-batch-finished"));
	const go = batchOf(find("go-batch-finished"));
	const compared = find("cpu-compared");
	const tsCpu = num(compared, "tsCpuMs");
	const goCpu = num(compared, "goCpuMs");
	const saved = num(compared, "saved");
	const top = topOf(tsAnswer);
	const first = top[0];

	// What each station's gas meter reads at this Step: the latest batch, or nothing yet.
	// During the route.go batch, the stove's reading is Node.js forwarding tickets: it counts for Go.
	const latest = (["go", "ts"] as const).find((lang) => seen(`${lang}-batch-finished`));
	const batches = { ts, go };
	const meters = {
		stove: latest ? batches[latest].node : 0,
		grill: latest ? batches[latest].go : 0,
		// The real time of the latest batch: both needles sweep over it.
		ms: latest ? batches[latest].ms : 0,
		forGo: latest === "go",
	};

	return {
		stage,
		executable: str(compiled, "name"),
		// Which station is cooking at this Step: the main stove for route.ts, the grill for route.go.
		stoveOn: stage === stepAt("ts-report") || stage === stepAt("ts-batch"),
		grillLit: seen("go-answered"),
		grillOn: stage === stepAt("grill") || stage === stepAt("go-batch"),
		passing: stage === stepAt("grill") || stage === stepAt("go-batch"),
		plates: { ts: seen("ts-answered"), go: seen("go-answered") },
		top,
		first,
		meters,
		ts,
		go,
		tsCpu,
		goCpu,
		saved,
		// Each total shows once its batch ran, so the comparison stays Step 7's moment.
		shown: { ts: seen("ts-batch-finished"), go: seen("go-batch-finished") },
		behind: behindOf(compiled, tsAnswer, goAnswer, first, tsCpu, goCpu, saved),
		readout: `${vocabulary[events[step.at]?.type ?? ""] ?? ""} · ${ms(events[step.at]?.t ?? 0)}`,
	};
}

/** The Analogy, made visible: `from` is the Step where each part first matters. */
function behindOf(
	compiled: TraceEvent | undefined,
	tsAnswer: TraceEvent | undefined,
	goAnswer: TraceEvent | undefined,
	first: Product | undefined,
	tsCpu: number,
	goCpu: number,
	saved: number,
): Behind[] {
	const megabytes = `${(num(compiled, "bytes") / 1_000_000).toFixed(1)} MB`;

	return [
		{
			scene: "The grill station",
			real: "the Go executable",
			value: megabytes,
			from: stepAt("recipes"),
		},
		{
			scene: "Setting it up",
			real: "next build, Go cache warm",
			value: ms(num(compiled, "buildMs")),
			from: stepAt("recipes"),
		},
		{
			scene: "The head cook",
			real: "next start, on Node.js",
			value: "every request",
			from: stepAt("opens"),
		},
		{
			scene: "The main stove",
			real: "route.ts",
			value: ms(num(tsAnswer, "ms")),
			from: stepAt("ts-report"),
		},
		{
			scene: "The grill cook",
			real: "route.go",
			value: ms(num(goAnswer, "ms")),
			from: stepAt("grill"),
		},
		{
			scene: "The plate",
			real: "the JSON answer",
			value: first?.sku ?? "",
			from: stepAt("plates"),
		},
		{
			scene: "Stove gas, all tickets",
			real: "route.ts CPU time",
			value: ms(tsCpu),
			from: stepAt("ts-batch"),
		},
		{
			scene: "Grill gas, plus passing",
			real: "route.go CPU time",
			value: ms(goCpu),
			from: stepAt("go-batch"),
		},
		{ scene: "Gas saved", real: "less CPU time", value: `${saved}%`, from: stepAt("go-batch") },
	];
}
