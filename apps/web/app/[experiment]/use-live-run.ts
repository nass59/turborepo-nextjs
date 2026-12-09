import {
	parseTrace,
	type ResolvedStep,
	resolveSteps,
	type Step,
	type Trace,
	type Vocabulary,
} from "@workspace/trace";
import { useState } from "react";

export type LiveRun =
	| { status: "idle" }
	| { status: "running" }
	| { status: "failed"; error: string }
	| { status: "done"; trace: Trace; steps: ResolvedStep[]; shown: boolean };

/** Starts a Run and validates the streamed Trace with the shared contract. Throws if it's broken. */
export async function startRun(slug: string, steps: Step[], vocabulary: Vocabulary) {
	const res = await fetch(`/api/run/${slug}`, { cache: "no-store" });

	if (!res.ok) {
		throw new Error(`the Run endpoint returned ${res.status}`);
	}

	// `parseTrace` checks every event against the Trace contract, so the parsed lines stay `unknown`.
	const lines: unknown[] = (await res.text())
		.split("\n")
		.filter(Boolean)
		.map((l) => JSON.parse(l));
	const trace = parseTrace({ events: lines }, vocabulary);

	return { trace, steps: resolveSteps(steps, trace, vocabulary) };
}

/**
 * A visitor's live Run of the Demo: idle, running, failed with a message, or done with its own
 * Trace, which the visitor can show or hide against the Reference Trace.
 */
export function useLiveRun(slug: string, steps: Step[], vocabulary: Vocabulary) {
	const [run, setRun] = useState<LiveRun>({ status: "idle" });

	const start = async () => {
		setRun({ status: "running" });

		try {
			setRun({ status: "done", shown: true, ...(await startRun(slug, steps, vocabulary)) });
		} catch (error) {
			setRun({ status: "failed", error: error instanceof Error ? error.message : String(error) });
		}
	};

	const toggleShown = () => {
		if (run.status === "done") {
			setRun({ ...run, shown: !run.shown });
		}
	};

	return { run, start, toggleShown };
}
