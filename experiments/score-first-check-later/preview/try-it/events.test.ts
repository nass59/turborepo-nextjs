import { describe, expect, it } from "vite-plus/test";
import type { TraceEvent } from "@workspace/trace";
import refused from "../fixtures/refused.json";
import { isRunning, likeEvents } from "./events";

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
