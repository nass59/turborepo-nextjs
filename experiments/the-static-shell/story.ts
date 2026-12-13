import type { Behind } from "@workspace/design-system/components/behind-the-scene";
import { stepIndex, type TraceEvent, type VisualizationProps } from "@workspace/trace";
import experiment from "./experiment";

/** The position of the Step with this id; throws on a typo. */
export const stepAt = (id: string) => stepIndex(experiment.steps, id);

export const WALK = 700; // one leg of a walk that the Trace doesn't time
export const TURN_MS = 1000; // one turn of the counter timer's needle
export const ms = (t: number) => `${Math.round(t)} ms`;

/**
 * The computer-store story at one Step, read from the Trace: every drawing of the store tells this.
 * The visitor asks for the keyboard; the one on show, with its price, is there from the start (the shell).
 * The clerk says to wait (the fallback), walks to the stockroom and comes back with the count (the hole).
 */
export function story({ trace, step, vocabulary }: VisualizationProps) {
	const find = (type: string) => trace.events.find((e) => e.type === type);
	// O(n) in events; n is 4 per Trace.
	const seen = (e?: TraceEvent) => e !== undefined && trace.events.indexOf(e) <= step.at;
	const text = (e: TraceEvent | undefined, key: string) => String(e?.data[key] ?? "");
	const shell = find("shell-received");
	const hole = find("hole-received");
	const now = trace.events[step.at]?.t ?? 0;
	const holeT = hole?.t ?? now;
	const shellIn = seen(shell);
	const holeIn = seen(hole);
	const stock = text(hole, "stock");
	const product = text(shell, "product");
	const [name = "", price = ""] = product.split(",").map((part) => part.trim());
	// The timer counts what the Trace says: a 900 ms Run turns it 0.9 of a turn.
	const counted = Math.min(now, holeT);
	// The clerk's walk to the stockroom and back is drawn 1.4× the wait, so the count lands after the
	// needle stops; at least 300 ms, so a fast Run still shows the trip. The walk back takes half of it.
	const wait = Math.round(Math.max(300, counted * 1.4));
	const fallback = text(shell, "fallback");
	const end = find("response-end");
	const stage = step.index;
	const browsing = shellIn && !holeIn; // the visitor looks at the keyboard on show
	// The Analogy, made visible: `from` is the Step where each part first matters.
	const behind: Behind[] = [
		{ scene: "The visitor's question", real: "the request", value: "", from: stepAt("request") },
		{
			scene: "The keyboard on show",
			real: "the static shell",
			value: ms(shell?.t ?? 0),
			from: stepAt("shell"),
		},
		{
			scene: "“One moment”",
			real: "the Suspense fallback",
			value: fallback,
			from: stepAt("fallback"),
		},
		{ scene: "The stock count", real: "the dynamic hole", value: ms(holeT), from: stepAt("hole") },
		{
			scene: "The same counter",
			real: "one response",
			value: ms(end?.t ?? holeT),
			from: stepAt("response"),
		},
	];

	return {
		// The shell and fallback Steps share one instant of the Trace; the story tells them one after the other.
		stage,
		shellIn,
		holeIn,
		browsing,
		// The clerk is in the stockroom: from the fallback's Step until the hole arrives.
		away: browsing && stage >= stepAt("fallback"),
		done: seen(end),
		name,
		price,
		fallback,
		behind,
		stock,
		inStock: Number.parseInt(stock, 10) > 0,
		shellT: shell?.t ?? 0,
		holeT,
		counted,
		wait,
		back: Math.round(wait / 2),
		readout: `${vocabulary[trace.events[step.at]?.type ?? ""] ?? ""} · ${ms(now)} · waited ${ms(counted)}`,
	};
}
