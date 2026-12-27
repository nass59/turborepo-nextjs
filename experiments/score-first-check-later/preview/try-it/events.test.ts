import { describe, expect, it } from "vite-plus/test";
import type { TraceEvent } from "@workspace/trace";
import refused from "../fixtures/refused.json";
import confirmed from "../reference-trace.json";
import { hasJustGoneBack, isRunning, likeEvents } from "./events";

/** The Trace as it was published after each of its events. */
const published = (trace: { events: TraceEvent[] }) =>
	likeEvents(trace.events).map((_, i, events) => events.slice(0, i + 1));

describe("isRunning", () => {
	it("is running from the first press until both hearts show the server's decision", () => {
		const running = published(refused).map(isRunning);

		expect(isRunning([])).toBe(false);
		expect(running.at(-1)).toBe(false);
		expect(running.slice(0, -1).every(Boolean)).toBe(true);
	});
});

describe("hasJustGoneBack", () => {
	it("is true once per refusal: when the guess leaves the heart, not when the server answers", () => {
		const back = published(refused).filter(hasJustGoneBack);

		expect(back).toHaveLength(1);
		expect(back[0]?.at(-1)).toMatchObject({ type: "settled", data: { side: "guesses" } });
	});

	it("is never true when the server says yes", () => {
		expect(published(confirmed).some(hasJustGoneBack)).toBe(false);
	});

	it("is never true when the request fails: the server refused nothing", () => {
		const failed = likeEvents(refused.events).map((event) =>
			event.type === "refused" ? { ...event, type: "failed" as const } : event,
		);

		expect(failed.some((_, i) => hasJustGoneBack(failed.slice(0, i + 1)))).toBe(false);
	});
});
