import type { Behind } from "@workspace/design-system/components/behind-the-scene";
import { stepIndex, type Trace, type VisualizationProps } from "@workspace/trace";
import { STAGES, type Stage } from "./events";
import experiment from "./experiment";

/** The position of the Step with this id; throws on a typo. */
export const stepAt = (id: string) => stepIndex(experiment.steps, id);

/** The trip each link leads to, from the Demo's home page, which the Trace doesn't record. */
export const TRIPS: Record<Stage, string> = {
	shell: "Tuscany",
	prefetch: "Norway",
	navigation: "Japan",
};

/** Not loaded at all, a sign holding its place, or in the browser. */
export type PartState = "absent" | "waiting" | "here";
type Late = { part: Stage; ms: number };

export type Room = {
	link: Stage;
	/** Whether the current Step is about this room. */
	focus: boolean;
	parts: Record<Stage, PartState>;
	/** The parts that missed the click, with their time after it; empty while nobody has clicked. */
	late: Late[];
	/** Whether the guest has walked in: the link was clicked. */
	guest: boolean;
	/** How many parts the server rendered before the click, on the Step that counts them. */
	renderedEarly?: number;
};

/** When a room is looked at: before its link's click, or once everything has arrived after it. */
type Moment = "before" | "after";
type View = { link: Stage; moment: Moment };

/** What the Trace holds about one link's visit. O(n) in events; n < 200 per Trace. */
function visitOf(trace: Trace, link: Stage) {
	const events = trace.events.filter((e) => e.data.link === link);
	const clicked = events.find((e) => e.type === "clicked")?.t ?? 0;
	const arrived = events.filter((e) => e.type === "arrived");
	const early = STAGES.filter((part) =>
		arrived.some((e) => e.data.part === part && e.data.beforeClick === true),
	);
	const late = arrived
		.filter((e) => e.data.beforeClick === false)
		.flatMap((e) => {
			const part = STAGES.find((stage) => stage === e.data.part);

			return part ? [{ part, ms: Math.round(e.t - clicked) }] : [];
		});
	const renderedEarly = events.filter((e) => e.type === "rendered" && e.t < clicked);

	return { early, late, renderedEarly: renderedEarly.map((e) => e.data.part) };
}

type Visit = ReturnType<typeof visitOf>;

/** The one link each Step looks at, and when. The first and last Steps look at no single link. */
function viewAt(stage: number): View | undefined {
	const views = new Map<number, View>([
		[stepAt("shell"), { link: "shell", moment: "before" }],
		[stepAt("click"), { link: "shell", moment: "after" }],
		[stepAt("prefetch"), { link: "prefetch", moment: "after" }],
		[stepAt("navigation"), { link: "navigation", moment: "after" }],
	]);

	return views.get(stage);
}

function partsAt(visit: Visit, moment: Moment | undefined): Record<Stage, PartState> {
	const state = (part: Stage): PartState => {
		if (!moment) {
			return "absent";
		}

		return moment === "after" || visit.early.includes(part) ? "here" : "waiting";
	};

	return {
		shell: state("shell"),
		prefetch: state("prefetch"),
		navigation: state("navigation"),
	};
}

/**
 * The three hotel rooms at one Step, read from the Trace. Each room is one link's visit, so events
 * are picked by their link and part, never by the Step's anchor, which is always in the first visit.
 */
export function story({ trace, step, vocabulary }: VisualizationProps) {
	const stage = step.index;
	const view = viewAt(stage);
	const counting = stage === stepAt("cost");
	const visits: Record<Stage, Visit> = {
		shell: visitOf(trace, "shell"),
		prefetch: visitOf(trace, "prefetch"),
		navigation: visitOf(trace, "navigation"),
	};

	const momentOf = (link: Stage): Moment | undefined => {
		if (counting) {
			return "before";
		}

		if (link === view?.link) {
			return view.moment;
		}

		// A room the story has left stays as the guest found it.
		return view && STAGES.indexOf(link) < STAGES.indexOf(view.link) ? "after" : undefined;
	};

	const rooms = STAGES.map((link): Room => {
		const focus = link === view?.link;
		const visit = visits[link];
		const guest = focus && view.moment === "after";

		return {
			link,
			focus,
			parts: partsAt(visit, momentOf(link)),
			late: guest ? visit.late : [],
			guest,
			renderedEarly: counting ? visit.renderedEarly.length : undefined,
		};
	});

	return {
		stage,
		rooms,
		/** Whether every room matters equally, so none is dimmed. */
		overview: !view,
		behind: behindRows(visits),
		words: view ? viewWords(view, visits[view.link]) : overviewWords(counting, visits),
		readout: readoutAt(),
	};

	function readoutAt() {
		if (counting) {
			return `Rendered before the click · ${counts(visits).join(", ")}`;
		}

		if (!view) {
			return vocabulary.shown ?? "";
		}

		const when = view.moment === "before" ? "before" : "at";

		return `"${view.link}" · ${visits[view.link].early.length} of ${STAGES.length} here ${when} the click`;
	}
}

const counts = (visits: Record<Stage, Visit>) =>
	STAGES.map((link) => visits[link].renderedEarly.length);

/** When a part came, in the few characters the panel has: "+N ms" counts from the click. */
function arrival(visit: Visit, part: Stage) {
	const late = visit.late.find((l) => l.part === part);

	return late ? `+${late.ms} ms` : "before";
}

/** The Analogy, made visible: `from` is the Step where each part first matters. */
function behindRows(visits: Record<Stage, Visit>): Behind[] {
	return [
		{
			scene: "The note on the door",
			real: "the link's prefetch value",
			value: "",
			from: stepAt("parts"),
		},
		{
			scene: "The room itself",
			real: "the shell",
			value: arrival(visits.shell, "shell"),
			from: stepAt("shell"),
		},
		{
			scene: `Welcome card, ${TRIPS.shell} room`,
			real: "below prefetch()",
			value: arrival(visits.shell, "prefetch"),
			from: stepAt("click"),
		},
		{
			scene: `Dinner, ${TRIPS.shell} room`,
			real: "below navigation()",
			value: arrival(visits.shell, "navigation"),
			from: stepAt("click"),
		},
		{
			scene: `Welcome card, ${TRIPS.prefetch} room`,
			real: "below prefetch()",
			value: arrival(visits.prefetch, "prefetch"),
			from: stepAt("prefetch"),
		},
		{
			scene: `Dinner, ${TRIPS.prefetch} room`,
			real: "below navigation()",
			value: arrival(visits.prefetch, "navigation"),
			from: stepAt("prefetch"),
		},
		{
			scene: `Dinner, ${TRIPS.navigation} room`,
			real: "below navigation()",
			value: arrival(visits.navigation, "navigation"),
			from: stepAt("navigation"),
		},
		{
			scene: "Prepared before anyone comes",
			real: "parts rendered before each click",
			value: counts(visits).join(", "),
			from: stepAt("cost"),
		},
	];
}

/** Each part's legend name, in the concept's words. */
const NAMES: Record<Stage, string> = {
	shell: "Shell",
	prefetch: "Below prefetch()",
	navigation: "Below navigation()",
};
const THINGS: Record<Stage, string> = {
	shell: "the room itself",
	prefetch: "the welcome card",
	navigation: "dinner",
};

type Words = { keys: Record<Stage, string>; scene: string };

const keysOf = (status: (part: Stage) => string): Words["keys"] => ({
	shell: `${NAMES.shell}: ${status("shell")}`,
	prefetch: `${NAMES.prefetch}: ${status("prefetch")}`,
	navigation: `${NAMES.navigation}: ${status("navigation")}`,
});

const listed = (parts: Stage[]) => parts.map((part) => THINGS[part]).join(", ");

/** The legend and the scene's description on a Step about one link. */
function viewWords({ link, moment }: View, visit: Visit): Words {
	const room = `The ${TRIPS[link]} room, with “${link}” on its door`;

	if (moment === "before") {
		const waiting = STAGES.filter((part) => !visit.early.includes(part));

		return {
			keys: keysOf((part) =>
				visit.early.includes(part) ? "here before the click" : "a sign holds its place",
			),
			scene: `${room}, holds ${listed(visit.early)}. Signs say “on its way” for ${listed(waiting)}. The guest is still outside.`,
		};
	}

	const late = (part: Stage) => visit.late.find((l) => l.part === part);
	const after = visit.late.map(({ part }) => part);
	const lateWords = after.length ? ` After the guest walked in came ${listed(after)}.` : "";

	return {
		keys: keysOf((part) => {
			const missed = late(part);

			return missed ? `${missed.ms} ms after the click` : "here before the click";
		}),
		scene: `The guest is in. ${room}, already held ${listed(visit.early)}.${lateWords}`,
	};
}

/** The same on the first Step, before anything loads, and on the last, which counts the renders. */
function overviewWords(counting: boolean, visits: Record<Stage, Visit>): Words {
	if (!counting) {
		return {
			keys: keysOf((part) => `${THINGS[part]}, not loaded yet`),
			scene: "Three empty rooms, each with a note on its door. The guest waits in the corridor.",
		};
	}

	const rooms = STAGES.map((link) => `“${link}” ${visits[link].renderedEarly.length}`).join(", ");

	return {
		keys: keysOf((part) => {
			// The Trace doesn't record the shell's render, so nothing is said about its cost.
			if (part === "shell") {
				return "not counted here";
			}

			const early = STAGES.filter((link) => visits[link].renderedEarly.includes(part));

			return `rendered before ${early.length} of ${STAGES.length} clicks`;
		}),
		scene: `Three prepared rooms and no guest inside. Parts rendered before the click: ${rooms}.`,
	};
}
