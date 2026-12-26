import {
	parseTrace,
	type ResolvedStep,
	resolveSteps,
	type Step,
	type Trace,
	type Vocabulary,
} from "@workspace/trace";
import { track } from "@vercel/analytics";
import { useState } from "react";
import type { ReplaySignal } from "@/lib/run-handler";

export type LiveRun =
	| { status: "idle" }
	| { status: "running" }
	| { status: "failed"; error: string }
	/** The Demo didn't run live (quota reached or unavailable): the stage replays the Reference Trace. */
	| { status: "replay"; reason: ReplaySignal["replay"] }
	| { status: "done"; trace: Trace; steps: ResolvedStep[]; shown: boolean };

const isReplay = (line: unknown): line is ReplaySignal =>
	typeof line === "object" &&
	line !== null &&
	"replay" in line &&
	(line.replay === "quota" || line.replay === "unavailable");

/**
 * Starts a Run and validates the streamed Trace with the shared contract. Returns `replay` when the
 * endpoint answers with a Replay signal instead. Throws if the Trace is broken.
 */
export async function startRun(
	slug: string,
	steps: Step[],
	vocabulary: Vocabulary,
	runStart?: string,
): Promise<ReplaySignal | { trace: Trace; steps: ResolvedStep[] }> {
	const res = await fetch(`/api/run/${slug}`, { cache: "no-store" });

	if (!res.ok) {
		throw new Error(`the Run endpoint returned ${res.status}`);
	}

	// `parseTrace` checks every event against the Trace contract, so the parsed lines stay `unknown`.
	const lines: unknown[] = (await res.text())
		.split("\n")
		.filter(Boolean)
		.map((l) => JSON.parse(l));

	const signal = lines.find(isReplay);

	if (signal) {
		return { replay: signal.replay };
	}

	const trace = parseTrace({ events: lines }, vocabulary);

	return { trace, steps: resolveSteps(steps, trace, vocabulary, runStart) };
}

/**
 * A visitor's live Run of the Demo: idle, running, failed with a message, or done with its own
 * Trace, which the visitor can show or hide against the Reference Trace.
 */
export function useLiveRun(slug: string, steps: Step[], vocabulary: Vocabulary, runStart?: string) {
	const [run, setRun] = useState<LiveRun>({ status: "idle" });

	const start = async () => {
		setRun({ status: "running" });

		try {
			const result = await startRun(slug, steps, vocabulary, runStart);
			track("run-pressed", { slug, outcome: "replay" in result ? "replay" : "live" });
			setRun(
				"replay" in result
					? { status: "replay", reason: result.replay }
					: { status: "done", shown: true, ...result },
			);
		} catch (error) {
			track("run-pressed", { slug, outcome: "failed" });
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
