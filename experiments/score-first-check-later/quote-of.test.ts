import { describe, expect, it } from "vite-plus/test";
import experiment from "./experiment";
import refused from "./fixtures/refused.json" with { type: "json" };
import { quoteOf } from "./quote-of";
import referenceTrace from "./reference-trace.json" with { type: "json" };
import { type LikeEvent, likeEvents } from "./try-it/events";

const lineOf = (event: LikeEvent) => quoteOf(event, experiment.quotes);

describe("quoteOf", () => {
	it.each([
		["the Reference Trace", referenceTrace, "confirmed"],
		["a refused press", refused, "refused"],
	])("gives every event of %s its line", (_, trace, answer) => {
		const events = likeEvents(trace.events);
		const linesOf = (type: string) => events.filter((e) => e.type === type).map(lineOf);

		expect(events.map(lineOf)).not.toContain(undefined);
		expect(linesOf("pressed")).toEqual(["onStart(liked);", "onStart(liked);"]);
		expect(linesOf("guess-shown")).toEqual(["showGuess(!liked);"]);
		expect(linesOf(answer)).toEqual([expect.stringContaining('ok ? "confirmed" : "refused"')]);
	});

	it("gives the server's work the line where it waits", () => {
		const worked = lineOf({ type: "worked", t: 409, data: { sides: ["waits"], took: 401 } });

		expect(worked).toContain("SERVER_WAIT * slower");
	});

	it.each(["left", "waited"] as const)("gives a request that %s the line that asks", (type) => {
		expect(lineOf({ type, t: 3, data: { sides: ["waits"] } })).toContain(
			"saveLike(slower, refuse)",
		);
	});

	it("gives each heart its own line when it shows the server's decision", () => {
		const settled = (side: "waits" | "guesses") =>
			lineOf({ type: "settled", t: 410, data: { side } });

		expect(settled("waits")).toContain("liked={liked}");
		expect(settled("guesses")).toContain("useOptimistic(liked)");
	});

	it("gives a line to a request that failed, and to an ignored press", () => {
		const failed = lineOf({
			type: "failed",
			t: 12,
			data: { sides: ["waits"], slower: 1, exact: true },
		});
		const ignored = lineOf({ type: "ignored", t: 100, data: { side: "guesses" } });

		expect(failed).toContain('"failed"');
		expect(ignored).toBe("onIgnored();");
	});
});
