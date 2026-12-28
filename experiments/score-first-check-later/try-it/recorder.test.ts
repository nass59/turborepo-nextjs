import { describe, expect, it } from "vite-plus/test";
import type { LikeEvent, Side } from "./events";
import { createRecorder } from "./recorder";

/** A recorder with a clock the test moves by hand, in ms. */
function record() {
	const clock = { now: 1000 };
	let events: LikeEvent[] = [];
	let refusals = 0;
	const recorder = createRecorder(
		(published) => {
			events = published;
		},
		() => {
			refusals++;
		},
		() => clock.now,
	);

	return {
		recorder,
		later: (ms: number) => {
			clock.now += ms;
		},
		/** The browser's entry for a request, in ms on the test's clock: its start, then the first byte of its answer. */
		departed: (startTime: number, responseStart: number) =>
			recorder.departed({ startTime, requestStart: startTime + 1, responseStart }),
		events: () => events,
		/** How many times the guess was taken back because the server refused. */
		refusals: () => refusals,
		/** The last Trace published, as "type side@time". */
		trace: () =>
			events.map(({ type, t, data }) =>
				"side" in data ? `${type} ${data.side}@${t}` : `${type} ${data.sides.join("+")}@${t}`,
			),
	};
}

const LIKED = { liked: true, waiting: false };
const NOT_LIKED = { liked: false, waiting: false };

/** Presses both hearts at once, and shows the guess 2 ms later. */
function pressBoth({ recorder, later }: ReturnType<typeof record>) {
	recorder.pressed("waits", false);
	recorder.pressed("guesses", false);
	later(2);
	recorder.shown("waits", { liked: false, waiting: true });
	recorder.shown("guesses", { liked: true, waiting: true });
}

describe("createRecorder", () => {
	it("records a press the server confirms", () => {
		const run = record();
		pressBoth(run);

		run.later(400);
		run.recorder.answered(["waits", "guesses"], "confirmed", 1);
		run.later(1);
		run.recorder.shown("waits", LIKED);
		run.recorder.shown("guesses", LIKED);

		expect(run.trace()).toEqual([
			"pressed waits@0",
			"pressed guesses@0",
			"guess-shown guesses@2",
			"confirmed waits+guesses@402",
			"settled waits@403",
			"settled guesses@403",
		]);
	});

	it.each(["refused", "failed"] as const)("settles a %s guess once the heart is back", (answer) => {
		const run = record();
		run.recorder.pressed("guesses", false);
		run.recorder.shown("guesses", { liked: true, waiting: true });

		run.later(400);
		run.recorder.answered(["guesses"], answer, 1);
		run.recorder.shown("guesses", LIKED);
		run.later(3);
		run.recorder.shown("guesses", NOT_LIKED);

		expect(run.trace().slice(2)).toEqual([`${answer} guesses@400`, "settled guesses@403"]);
	});

	it("records a like taken back the same way", () => {
		const run = record();
		run.recorder.pressed("guesses", true);

		run.recorder.shown("guesses", { liked: false, waiting: true });
		run.later(400);
		run.recorder.answered(["guesses"], "confirmed", 1);
		run.recorder.shown("guesses", NOT_LIKED);

		expect(run.trace()).toEqual([
			"pressed guesses@0",
			"guess-shown guesses@0",
			"confirmed guesses@400",
			"settled guesses@400",
		]);
	});

	it("keeps one event when the page changes again for another reason", () => {
		const run = record();
		pressBoth(run);
		const before = run.trace();

		run.later(50);
		run.recorder.shown("guesses", { liked: true, waiting: true });

		expect(run.trace()).toEqual(before);
	});

	it.each([
		[5, 1600],
		[20, 7600],
	])("leaves out only the wait added when %i times slower", (slower, added) => {
		const run = record();
		pressBoth(run);

		// 35 ms of network and browser, which Slow time doesn't stretch.
		run.later(400 + added + 35);
		run.recorder.answered(["waits", "guesses"], "confirmed", slower);
		run.later(3);
		run.recorder.shown("waits", LIKED);

		expect(run.trace().slice(2)).toEqual([
			"guess-shown guesses@2",
			"confirmed waits+guesses@437",
			"settled waits@440",
		]);
	});

	it("doesn't guess what to leave out of a request that failed", () => {
		const run = record();
		run.recorder.pressed("waits", false);

		run.later(12);
		run.recorder.answered(["waits"], "failed", 20);

		expect(run.trace()).toEqual(["pressed waits@0", "failed waits@12"]);
	});

	it("puts a second heart, pressed while the first waits, on the same axis", () => {
		const run = record();
		run.recorder.pressed("waits", false);
		run.later(100);
		run.recorder.pressed("guesses", false);

		run.later(300);
		run.recorder.answered(["waits"], "confirmed", 1);
		run.later(400);
		run.recorder.answered(["guesses"], "confirmed", 1);

		expect(run.trace()).toEqual([
			"pressed waits@0",
			"pressed guesses@100",
			"confirmed waits@400",
			"confirmed guesses@800",
		]);
	});

	it("keeps the events in order when a heart is pressed during the wait Slow time added", () => {
		const run = record();
		run.recorder.pressed("waits", false);
		run.later(1000);
		run.recorder.pressed("guesses", false);

		run.later(1000);
		run.recorder.answered(["waits"], "confirmed", 5);
		run.later(2000);
		run.recorder.answered(["guesses"], "confirmed", 5);

		expect(run.trace()).toEqual([
			"pressed waits@0",
			"pressed guesses@400",
			"confirmed waits@400",
			"confirmed guesses@800",
		]);
	});

	it("places such a press late by the answer's trip back, and no more", () => {
		const run = record();
		run.recorder.pressed("waits", false);
		run.later(1000);
		run.recorder.pressed("guesses", false);

		// The server answers at 2000, and the browser hears it 50 ms later.
		run.later(1050);
		run.recorder.answered(["waits"], "confirmed", 5);

		expect(run.trace()).toEqual(["pressed waits@0", "pressed guesses@450", "confirmed waits@450"]);
	});

	it.each([
		[1, true],
		[5, false],
	])("after a heart it left out fails %i times slower, exact is %s", (slower, exact) => {
		const run = record();
		run.recorder.pressed("waits", false);
		run.recorder.pressed("guesses", false);
		run.recorder.answered(["waits"], "confirmed", 1);
		run.recorder.shown("waits", LIKED);
		run.recorder.pressed("waits", true);

		run.later(700);
		run.recorder.answered(["guesses"], "failed", slower);
		run.later(400);
		run.recorder.answered(["waits"], "confirmed", 1);

		expect(run.trace()).toEqual(["pressed waits@0", "confirmed waits@1100"]);
		expect(run.events().at(-1)?.data).toMatchObject({ exact });
	});

	it("starts a new Trace at the next press", () => {
		const run = record();
		run.recorder.pressed("waits", false);
		run.later(400);
		run.recorder.answered(["waits"], "confirmed", 5);
		run.recorder.shown("waits", LIKED);

		run.later(900);
		run.recorder.pressed("guesses", false);

		expect(run.trace()).toEqual(["pressed guesses@0"]);
	});

	it("starts again when a heart is pressed twice, and ignores the answer to a heart it left out", () => {
		const run = record();
		run.recorder.pressed("waits", false);
		run.recorder.pressed("guesses", false);
		run.later(400);
		run.recorder.answered(["waits"], "confirmed", 1);
		run.recorder.shown("waits", LIKED);

		run.recorder.pressed("waits", true);
		run.later(400);
		run.recorder.answered(["guesses"], "confirmed", 1);
		run.recorder.shown("guesses", LIKED);

		expect(run.trace()).toEqual(["pressed waits@0"]);
	});
});

describe("createRecorder, on how long the server worked", () => {
	const workedIn = (events: LikeEvent[]) => events.filter((e) => e.type === "worked");

	it.each(["confirmed", "refused"] as const)("lists it just before a %s answer", (answer) => {
		const run = record();
		pressBoth(run);

		run.later(409);
		run.recorder.answered(["waits", "guesses"], answer, 1, 401.26);

		expect(run.trace().slice(3)).toEqual([
			"worked waits+guesses@411",
			`${answer} waits+guesses@411`,
		]);
		expect(workedIn(run.events())[0]?.data).toEqual({ sides: ["waits", "guesses"], took: 401.3 });
	});

	it.each([
		[5, 2001.5, 401.5],
		[20, 8000, 400],
		// A clock that runs a little fast must not give a negative time.
		[5, 1599.9, 0],
	])("leaves out the wait added when %i times slower: %d ms take %d ms", (slower, worked, took) => {
		const run = record();
		run.recorder.pressed("waits", false);

		run.later(worked + 9);
		run.recorder.answered(["waits"], "confirmed", slower, worked);

		expect(workedIn(run.events()).map(({ data }) => data)).toEqual([{ sides: ["waits"], took }]);
	});

	it("lists it only for the hearts of this Trace", () => {
		const run = record();
		pressBoth(run);
		run.recorder.pressed("waits", false);

		run.recorder.answered(["waits", "guesses"], "confirmed", 1, 400);

		expect(workedIn(run.events()).map(({ data }) => data)).toEqual([
			{ sides: ["waits"], took: 400 },
		]);
	});

	it("lists nothing for a request that failed", () => {
		const run = record();
		run.recorder.pressed("waits", false);

		run.recorder.answered(["waits"], "failed", 1, undefined);

		expect(run.trace()).toEqual(["pressed waits@0", "failed waits@0"]);
	});

	// A page open during a deployment can get an answer from another version of the server.
	it.each([undefined, Number.NaN, Number.POSITIVE_INFINITY, -1, "400"])(
		"keeps the answer when the server's time is %s",
		(worked) => {
			const run = record();
			run.recorder.pressed("waits", false);

			run.recorder.answered(["waits"], "confirmed", 1, worked as number);

			expect(run.trace()).toEqual(["pressed waits@0", "confirmed waits@0"]);
		},
	);
});

describe("createRecorder, on the requests", () => {
	const requestsOf = (run: ReturnType<typeof record>) =>
		run.trace().filter((event) => /^(waited|left)/.test(event));

	/** Presses one heart, which asks the server at once. */
	function press({ recorder }: ReturnType<typeof record>, side: Side) {
		recorder.pressed(side, false);
		recorder.asked([side]);
	}

	/** Two quick presses: the second request starts 0.5 ms before the page shows the first answer. */
	function pressTwice(run: ReturnType<typeof record>) {
		press(run, "waits");
		run.later(100);
		press(run, "guesses");
		run.later(310);
		run.recorder.answered(["waits"], "confirmed", 1);
	}

	it("lists when a request left once it is answered, not before", () => {
		const run = record();
		press(run, "waits");

		run.departed(1002, 1405);
		const before = requestsOf(run);
		run.later(410);
		run.recorder.answered(["waits"], "confirmed", 1);

		expect(before).toEqual([]);
		expect(run.trace()).toEqual(["pressed waits@0", "left waits@3", "confirmed waits@410"]);
	});

	it("lists it once, in its place, when the browser tells after the heart has settled", () => {
		const run = record();
		press(run, "waits");
		run.later(410);
		run.recorder.answered(["waits"], "confirmed", 1);
		run.recorder.shown("waits", LIKED);

		run.departed(1002, 1405);

		expect(run.trace()).toEqual([
			"pressed waits@0",
			"left waits@3",
			"confirmed waits@410",
			"settled waits@410",
		]);
	});

	it("lists one request for both hearts, asked just before they are pressed", () => {
		const run = record();
		run.recorder.asked(["waits", "guesses"]);
		pressBoth(run);

		run.later(400);
		run.recorder.answered(["waits", "guesses"], "confirmed", 1);
		run.departed(1002.5, 1400);

		expect(requestsOf(run)).toEqual(["left waits+guesses@3.5"]);
	});

	it("gives each of two quick presses its own departure, and says that the second one waited", () => {
		const run = record();
		pressTwice(run);

		run.departed(1002, 1405);
		run.departed(1409.5, 1812);
		run.later(410);
		run.recorder.answered(["guesses"], "confirmed", 1);

		expect(requestsOf(run)).toEqual(["left waits@3", "waited guesses@100", "left guesses@410.5"]);
	});

	it("corrects the departure of a like that waited behind the Challenge", () => {
		const run = record();
		press(run, "waits");
		run.later(820);
		run.recorder.answered(["waits"], "confirmed", 1);

		// The Challenge's request was ahead in the queue, and has the same address.
		run.departed(1002, 1405);
		run.departed(1410, 1815);

		expect(requestsOf(run)).toEqual(["left waits@411"]);
	});

	it("leaves out a request of the Challenge sent before the press, or after the answer", () => {
		const run = record();
		press(run, "waits");

		run.departed(900, 1300);
		run.later(820);
		run.recorder.answered(["waits"], "confirmed", 1);
		run.departed(1819, 2220);

		expect(requestsOf(run)).toEqual([]);
	});

	it("says that a request waited behind one of the Trace before, and never when that one left", () => {
		const run = record();
		pressTwice(run);
		run.recorder.shown("waits", LIKED);

		press(run, "waits");
		run.later(400);
		run.recorder.answered(["guesses"], "confirmed", 1);
		run.departed(1412, 1808);
		run.recorder.shown("guesses", LIKED);
		run.recorder.pressed("guesses", true);

		expect(requestsOf(run)).toEqual(["waited waits@0"]);
	});

	it("never lists a request of the Trace before, even if its heart is pressed again before the answer", () => {
		const run = record();
		press(run, "guesses");
		run.later(1);
		press(run, "guesses");

		run.later(410);
		run.recorder.answered(["guesses"], "confirmed", 1);
		run.departed(1003, 1405);

		expect(requestsOf(run)).toEqual(["waited guesses@0"]);
	});

	it("forgets the requests already answered when a new Trace starts", () => {
		const run = record();
		press(run, "waits");
		run.later(410);
		run.recorder.answered(["waits"], "confirmed", 1);
		run.recorder.shown("waits", LIKED);
		run.later(1000);

		press(run, "waits");
		run.departed(1002, 1405);

		expect(run.trace()).toEqual(["pressed waits@0"]);
	});

	it("lists no departure for a request that failed, and lets the next one go at once", () => {
		const run = record();
		press(run, "waits");
		run.departed(1002, 1005);
		run.later(10);
		run.recorder.answered(["waits"], "failed", 1);
		run.recorder.shown("waits", NOT_LIKED);

		const failed = requestsOf(run);
		press(run, "waits");

		expect(failed).toEqual([]);
		expect(requestsOf(run)).toEqual([]);
	});

	it("keeps the events in order in Slow time", () => {
		const run = record();
		press(run, "waits");
		run.later(100);
		press(run, "guesses");
		run.later(1910);
		run.recorder.answered(["waits"], "confirmed", 5, 2001);
		run.departed(1002, 3005);
		run.later(2010);
		run.recorder.answered(["guesses"], "confirmed", 5, 2001);
		run.departed(3009, 5015);

		const times = run.events().map(({ t }) => t);

		expect(times).toEqual([...times].sort((a, b) => a - b));
		expect(run.trace()).toEqual([
			"pressed waits@0",
			"left waits@3",
			"pressed guesses@100",
			"waited guesses@100",
			"worked waits@410",
			"confirmed waits@410",
			"left guesses@410",
			"worked guesses@820",
			"confirmed guesses@820",
		]);
	});
});

describe("createRecorder, on a press the heart ignores", () => {
	it("records a fast double press as one press, and writes the ignored one once", () => {
		const run = record();
		run.recorder.pressed("guesses", false);
		run.recorder.shown("guesses", { liked: true, waiting: true });

		run.later(100);
		run.recorder.ignored("guesses");
		run.later(100);
		run.recorder.ignored("guesses");
		run.later(200);
		run.recorder.answered(["guesses"], "confirmed", 1);
		run.recorder.shown("guesses", LIKED);

		expect(run.trace()).toEqual([
			"pressed guesses@0",
			"guess-shown guesses@0",
			"ignored guesses@100",
			"confirmed guesses@400",
			"settled guesses@400",
		]);
	});

	it("leaves out a press made before the heart has a Trace, or after it", () => {
		const run = record();
		run.recorder.ignored("waits");
		pressBoth(run);
		run.recorder.answered(["waits", "guesses"], "confirmed", 1);
		run.recorder.shown("waits", LIKED);
		run.recorder.shown("guesses", LIKED);

		run.recorder.ignored("waits");

		expect(run.trace().filter((event) => event.startsWith("ignored"))).toEqual([]);
	});
});

describe("createRecorder, counting refusals", () => {
	/** Answers both hearts, then shows them as the server left them. */
	function answerBoth(run: ReturnType<typeof record>, answer: "confirmed" | "refused" | "failed") {
		const heart = answer === "confirmed" ? LIKED : NOT_LIKED;
		run.recorder.answered(["waits", "guesses"], answer, 1);
		run.recorder.shown("waits", heart);
		run.recorder.shown("guesses", heart);
		run.recorder.shown("guesses", heart);
	}

	it("counts a refusal once, when the guess leaves the heart and not when the server answers", () => {
		const run = record();
		pressBoth(run);

		run.recorder.answered(["waits", "guesses"], "refused", 1);
		run.recorder.shown("guesses", LIKED);
		const before = run.refusals();
		run.recorder.shown("guesses", NOT_LIKED);
		run.recorder.shown("guesses", NOT_LIKED);

		expect(before).toBe(0);
		expect(run.refusals()).toBe(1);
	});

	it("counts each refusal, one press after the other", () => {
		const run = record();

		pressBoth(run);
		answerBoth(run, "refused");
		pressBoth(run);
		answerBoth(run, "refused");

		expect(run.refusals()).toBe(2);
	});

	it.each(["confirmed", "failed"] as const)("counts nothing when the request is %s", (answer) => {
		const run = record();
		pressBoth(run);

		answerBoth(run, answer);

		expect(run.refusals()).toBe(0);
	});

	it("counts a refusal whose heart left the Trace, because the other heart was pressed again", () => {
		const run = record();
		run.recorder.pressed("waits", false);
		run.recorder.pressed("guesses", false);
		run.recorder.shown("guesses", { liked: true, waiting: true });
		run.recorder.answered(["waits"], "refused", 20);
		run.recorder.shown("waits", NOT_LIKED);

		run.recorder.pressed("waits", false);
		run.recorder.answered(["guesses"], "refused", 20);
		run.recorder.shown("guesses", NOT_LIKED);

		expect(run.refusals()).toBe(1);
	});
});
