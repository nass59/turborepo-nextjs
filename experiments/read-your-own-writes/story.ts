import type { Behind } from "@workspace/design-system/components/behind-the-scene";
import { stepIndex, type TraceEvent, type VisualizationProps } from "@workspace/trace";
import experiment from "./experiment";

/** The position of the Step with this id; throws on a typo. */
export const stepAt = (id: string) => stepIndex(experiment.steps, id);

export const WALK = 700; // one walk between the desk and the board, which the Trace doesn't time
export const ms = (t: number) => `${Math.round(t)} ms`;

const names = (e: TraceEvent | undefined, key: string) => {
	const value = e?.data[key];

	return Array.isArray(value) ? value.map(String) : [];
};

const num = (e: TraceEvent | undefined, key: string) => Number(e?.data[key] ?? 0);

/**
 * The secretary's trip to the register cabinet and back, drawn 3× slower than the Trace so the
 * eye can follow it: a 500 ms copy is a 1.5 s trip. At least 900 ms, so a fast Run still shows it.
 */
const tripOf = (copied: number) => Math.round(Math.max(900, copied * 3));

/** How long the secretary's trip to the register lasts at this Step, or 0 when they stay at the desk. */
function tripAt(stage: number, copied: number, dramaMs: number) {
	if (stage === stepAt("stale")) {
		return tripOf(copied); // in the background, started by the stale read
	}

	if (stage === stepAt("drama-signup")) {
		return tripOf(dramaMs); // before answering the drama sign-up
	}

	return 0;
}

/**
 * The school noticeboard at one Step, read from the Trace: every drawing of the corridor tells this.
 * The student signs up for chess; the secretary writes "old" on its sheet and leaves it up, so the
 * student's next look misses their name until a new copy goes up. Then the student signs up for drama;
 * the secretary takes its sheet down and copies a new one before answering, their name on it.
 */
export function story({ trace, step, vocabulary }: VisualizationProps) {
	// O(n) in events; n is 8 per Trace.
	const find = (type: string) => trace.events.find((e) => e.type === type);
	const board = find("board-read");
	const chessAnswer = find("chess-answered");
	const stale = find("stale-read");
	const refreshed = find("refreshed");
	const dramaAnswer = find("drama-answered");
	const fresh = find("fresh-read");
	const stage = step.index;
	const now = trace.events[step.at]?.t ?? 0;
	// The background copy starts with the stale read and lands when a look first shows the new sheet.
	const copied = (refreshed?.t ?? 0) - (stale?.t ?? 0);
	const dramaMs = num(dramaAnswer, "ms");
	const atDesk = stage === stepAt("chess-signup") || stage === stepAt("drama-signup");
	const chessNames =
		stage >= stepAt("refreshed") ? names(refreshed, "chess") : names(board, "chess");
	const dramaNames =
		stage >= stepAt("drama-signup") ? names(fresh, "drama") : names(board, "drama");
	// The Analogy, made visible: `from` is the Step where each part first matters.
	const behind: Behind[] = [
		{
			scene: "The sheets on the board",
			real: "cached copies, tagged by club",
			value: ms(num(board, "ms")),
			from: stepAt("board"),
		},
		{
			scene: "Signing up at the desk",
			real: "a Server Action",
			value: ms(num(chessAnswer, "ms")),
			from: stepAt("chess-signup"),
		},
		{
			scene: "“Old” on the chess sheet",
			real: "revalidateTag(…, 'max')",
			value: "",
			from: stepAt("chess-signup"),
		},
		{
			scene: "The old chess sheet",
			real: "a stale read",
			value: ms(num(stale, "ms")),
			from: stepAt("stale"),
		},
		{
			scene: "Copying a new sheet",
			real: "background revalidation",
			value: ms(copied),
			from: stepAt("refreshed"),
		},
		{
			scene: "Drama sheet taken down",
			real: "updateTag",
			value: ms(dramaMs),
			from: stepAt("drama-signup"),
		},
		{
			scene: "The board, read again",
			real: "a fresh read",
			value: ms(num(fresh, "ms")),
			from: stepAt("compare"),
		},
	];

	return {
		stage,
		name: String(find("chess-sent")?.data.name ?? ""),
		atDesk,
		chessNames,
		dramaNames,
		dramaBefore: names(board, "drama"),
		// "Old" is written on the chess sheet from the sign-up until the new copy replaces it.
		chessOld: stage === stepAt("chess-signup") || stage === stepAt("stale"),
		// The drama sheet is down while the secretary copies it, only on its sign-up's Step.
		dramaDown: stage === stepAt("drama-signup"),
		trip: tripAt(stage, copied, dramaMs),
		behind,
		copied,
		dramaMs,
		staleMs: num(stale, "ms"),
		readout: `${vocabulary[trace.events[step.at]?.type ?? ""] ?? ""} · ${ms(now)}`,
	};
}
