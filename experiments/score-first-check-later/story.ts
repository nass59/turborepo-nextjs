import type { Behind } from "@workspace/design-system/components/behind-the-scene";
import { stepIndex, type VisualizationProps } from "@workspace/trace";
import experiment from "./experiment";

/** The position of the Step with this id; throws on a typo. */
export const stepAt = (id: string) => stepIndex(experiment.steps, id);

export const KICK = 500; // the ball's flight into the net, which the Trace doesn't time
export const ms = (t: number) => `${Math.round(t)} ms`;

/**
 * The match at one Step, read from the Trace: every drawing of the pitch tells this.
 * The striker scores and the board puts the goal up at once (the optimistic state). The referee
 * watches the replay (the Server Action) and either lets it stand or calls it offside, and then
 * the board goes back to the official score (the real state).
 */
export function story({ trace, step, vocabulary }: VisualizationProps) {
	const find = (type: string) => trace.events.find((e) => e.type === type);
	const t = (type: string) => find(type)?.t ?? 0;
	const now = trace.events[step.at]?.t ?? 0;
	// The scoreboard shows the last state the Trace read off the page, up to this Step.
	const board = trace.events
		.slice(0, step.at + 1)
		.reverse()
		.find((e) => typeof e.data.score === "string");
	const score = String(board?.data.score ?? "0");
	const guess = board?.data.pending === true;
	const call = (type: string) => String(find(type)?.data.call ?? "");
	const stage = step.index;
	// The ball sits in the net from each shot until the referee's call sends it back to the spot.
	const inNet = [stepAt("shot"), stepAt("shown"), stepAt("offside")].includes(stage);
	// The Analogy, made visible: `from` is the Step where each part first matters.
	const behind: Behind[] = [
		{ scene: "The shot", real: "the form's action", value: "", from: stepAt("shot") },
		{
			scene: "The board's guess",
			real: "the optimistic state",
			value: ms(t("goal-shown")),
			from: stepAt("shown"),
		},
		{
			scene: "The referee's call",
			real: "the Server Action's answer",
			value: ms(t("goal-confirmed")),
			from: stepAt("confirmed"),
		},
		{
			scene: "The official score",
			real: "the real state",
			value: String(find("goal-confirmed")?.data.score ?? ""),
			from: stepAt("confirmed"),
		},
		{
			scene: "Back to the official score",
			real: "the rollback",
			value: ms(t("rolled-back")),
			from: stepAt("rolled-back"),
		},
	];

	return {
		stage,
		score,
		guess,
		inNet,
		goalCall: call("goal-confirmed"),
		offsideCall: call("rolled-back"),
		shownT: t("goal-shown"),
		confirmedT: t("goal-confirmed"),
		rolledBackT: t("rolled-back"),
		behind,
		readout: `${vocabulary[trace.events[step.at]?.type ?? ""] ?? ""} · ${ms(now)} · board says ${score}`,
	};
}
