import type { TraceEvent, Vocabulary } from "@workspace/trace";

export const vocabulary: Vocabulary = {
	shown: "Home page shown",
	rendered: "Part rendered on the server",
	arrived: "Part arrived in the browser",
	clicked: "Link clicked",
};

/** The Demo file the Trace is about, relative to this package. */
export const code = "demo/app/[slug]/page.tsx";

/**
 * Next.js's navigation stages, in order. Each names both a `<Link prefetch>` value and the part of
 * the page that waits for that stage.
 */
export const STAGES = ["shell", "prefetch", "navigation"] as const;
export type Stage = (typeof STAGES)[number];

type Times = Partial<Record<Stage, number>>;

/** One visit in a fresh browser: the home page, a pause, then a click on one link. Times are epoch ms. */
export type Visit = {
	/** The `prefetch` value of the link the visit is about. */
	link: Stage;
	shown: number;
	clicked: number;
	/** Each time the server ran a part's cached function. The shell is rendered at build time, so it is never here. */
	rendered: { part: Stage; t: number }[];
	/** When the first response holding each part had fully arrived. */
	downloaded: Times;
	/** When each part first appeared on screen. */
	onScreen: Times;
};

/** A few frames: far less than a Stand-in, so a part that had to be fetched again can't pass. */
const SAME_VIEW_MS = 100;

const round = (ms: number) => Math.round(ms * 10) / 10;

function arrival(visit: Visit, part: Stage): { t: number; beforeClick: boolean } {
	const downloaded = visit.downloaded[part];
	const onScreen = visit.onScreen[part];
	const pageShown = visit.onScreen.shell;

	if (onScreen === undefined || pageShown === undefined) {
		throw new Error(`prefetch="${visit.link}": the ${part} part never arrived`);
	}

	if (downloaded === undefined || downloaded >= visit.clicked) {
		return { t: onScreen, beforeClick: false };
	}

	const late = onScreen - pageShown;

	if (late > SAME_VIEW_MS) {
		throw new Error(
			`prefetch="${visit.link}": the ${part} part was downloaded before the click but shown ${Math.round(late)} ms after the page`,
		);
	}

	return { t: downloaded, beforeClick: true };
}

function visitEvents(visit: Visit): TraceEvent[] {
	const { link, shown, clicked, rendered } = visit;

	const events: TraceEvent[] = [
		{ type: "shown", t: shown, data: { link } },
		{ type: "clicked", t: clicked, data: { link } },
		...rendered.map(({ part, t }) => ({ type: "rendered", t, data: { link, part } })),
		...STAGES.map((part) => {
			const { t, beforeClick } = arrival(visit, part);

			return { type: "arrived", t, data: { link, part, beforeClick } };
		}),
	];

	return events.sort((a, b) => a.t - b.t);
}

/**
 * Turns the visits, in the order they were made, into Trace events timed from the first home page
 * being shown. Throws when a part never arrived, or was downloaded early but not shown with the page.
 */
export function visitsEvents(visits: Visit[]): TraceEvent[] {
	const start = visits[0]?.shown ?? 0;

	return visits.flatMap(visitEvents).map((event) => ({ ...event, t: round(event.t - start) }));
}
