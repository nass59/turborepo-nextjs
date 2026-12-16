import { LiveUnavailable, type TraceEvent } from "@workspace/trace";

type Club = "chess" | "drama";

const round = (ms: number) => Math.round(ms * 10) / 10;
const FIRST_NAMES = [
	"Mia",
	"Noah",
	"Lena",
	"Omar",
	"Yuki",
	"Ravi",
	"Sofia",
	"Theo",
	"Ines",
	"Kofi",
];
const LOOK_EVERY = 50; // ms between looks while the background refresh runs
const LOOKS_MAX = 60; // 3 s: the refresh reads the register once, about 500 ms

/** The names on one club's sheet, as the page's HTML lists them. */
function sheetOf(html: string, club: Club) {
	const list = new RegExp(`<ol id="${club}">(.*?)</ol>`, "s").exec(html)?.[1];

	if (list === undefined) {
		throw new Error(`the Demo's HTML has no #${club} sheet: did its markup change?`);
	}

	return [...list.matchAll(/<li>(.*?)<\/li>/g)].map((m) => m[1] ?? "");
}

/** The Server Action id of a sign-up form, from the hidden field React renders into it. */
function actionOf(html: string, club: Club) {
	const id = new RegExp(
		`id="join-${club}"[^>]*><input type="hidden" name="\\$ACTION_ID_(\\w+)"`,
	).exec(html)?.[1];

	if (id === undefined) {
		throw new Error(
			`the Demo's HTML has no #join-${club} form with an action: did its markup change?`,
		);
	}

	return id;
}

/** A name on neither sheet yet, so each read can tell whether this Run's sign-up is on it. */
function newName(taken: string[]) {
	const pick = () =>
		`${FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)]} ${String.fromCharCode(65 + Math.floor(Math.random() * 26))}.`;

	// 260 names, at most 10 on the board: a free one comes almost always on the first try.
	for (let i = 0; i < 20; i++) {
		const name = pick();

		if (!taken.includes(name)) {
			return name;
		}
	}

	throw new Error("no free name for the sign-up");
}

/** Talks to the Demo page at `url` the way a browser does, timing each request. */
function demoAt(url: URL, headers: HeadersInit) {
	const forwarded = Object.fromEntries(new Headers(headers));

	const timed = async (init: RequestInit) => {
		const start = performance.now();
		const res = await fetch(url, { cache: "no-store", ...init });

		if (!res.ok) {
			throw new Error(`Demo returned ${res.status}`);
		}

		const body = await res.text();

		return { body, ms: round(performance.now() - start) };
	};

	return {
		/** Loads the page, like opening it in a browser. */
		look: () => timed({ headers: forwarded }),
		/**
		 * Submits a sign-up form the way React does once the page is interactive: a POST naming the
		 * Server Action, with the form encoded as React's client encodes it: the form's fields under
		 * `_1_` first, then the arguments, `["$K1"]`, pointing at them. In the other order, they're lost.
		 */
		submit: (action: string, name: string) => {
			const form = new FormData();
			form.append("_1_name", name);
			form.append("0", '["$K1"]');

			return timed({
				method: "POST",
				body: form,
				headers: {
					...forwarded,
					accept: "text/x-component",
					"next-action": action,
					origin: url.origin,
				},
			});
		},
	};
}

/**
 * Runs the Demo: signs up for the chess club, whose action calls `revalidateTag`, then for the
 * drama club, whose action calls `updateTag`, and reads the board after each one.
 * Used by `record` against `next start`, and by the site's Run endpoint for a visitor's Run.
 */
export async function* run(url: URL, headers: HeadersInit = {}): AsyncGenerator<TraceEvent> {
	const start = performance.now();
	const since = () => round(performance.now() - start);
	const demo = demoAt(url, headers);

	const first = await demo.look();
	const board = { chess: sheetOf(first.body, "chess"), drama: sheetOf(first.body, "drama") };
	const name = newName([...board.chess, ...board.drama]);
	yield { type: "board-read", t: since(), data: { ms: first.ms, ...board } };

	yield { type: "chess-sent", t: since(), data: { name } };
	const chess = await demo.submit(actionOf(first.body, "chess"), name);
	yield {
		type: "chess-answered",
		t: since(),
		data: { ms: chess.ms, rendered: chess.body.includes(name) },
	};

	const stale = await demo.look();
	const staleSheet = sheetOf(stale.body, "chess");

	// With several server instances, the read can land where the sign-up never happened.
	if (staleSheet.includes(name)) {
		throw new LiveUnavailable("the chess sheet already had the new name: it was never stale");
	}

	yield { type: "stale-read", t: since(), data: { ms: stale.ms, chess: staleSheet } };
	yield await refreshed(demo.look, name, since);

	yield { type: "drama-sent", t: since(), data: { name } };
	const drama = await demo.submit(actionOf(first.body, "drama"), name);
	const after = await demo.look();
	const freshSheet = sheetOf(after.body, "drama");

	// The answer's payload holds the whole board, chess sheet included, so only the drama sheet itself
	// shows that `updateTag` refreshed it. With several instances, the read can also land elsewhere.
	if (!freshSheet.includes(name)) {
		throw new LiveUnavailable("the drama sheet didn't show the new name right after its sign-up");
	}

	yield { type: "drama-answered", t: since(), data: { ms: drama.ms, rendered: true } };
	yield { type: "fresh-read", t: since(), data: { ms: after.ms, drama: freshSheet } };
}

/** Looks at the board until the chess sheet shows `name`: the background refresh has landed. */
async function refreshed(
	look: () => Promise<{ body: string; ms: number }>,
	name: string,
	since: () => number,
): Promise<TraceEvent> {
	for (let looks = 1; looks <= LOOKS_MAX; looks++) {
		await new Promise((resolve) => setTimeout(resolve, LOOK_EVERY));
		const { body, ms } = await look();
		const chess = sheetOf(body, "chess");

		if (chess.includes(name)) {
			return { type: "refreshed", t: since(), data: { ms, chess, looks } };
		}
	}

	throw new LiveUnavailable(`the chess sheet never showed the new name in ${LOOKS_MAX} looks`);
}
