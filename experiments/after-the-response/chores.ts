import type { TraceEvent } from "@workspace/trace";

/** The chores the Demo hands to `after()`, by the event type each one logs when it finishes. */
export const CHORES = ["visit-counted", "email-sent"];

/**
 * The Trace event for one line of the Demo's server log, timed from `start` (epoch ms), or
 * undefined for any other line: `next start` logs its own lines too.
 */
export function choreEvent(line: string, start: number): TraceEvent | undefined {
	const parsed = (() => {
		try {
			return JSON.parse(line) as unknown;
		} catch {
			return undefined;
		}
	})();

	if (typeof parsed !== "object" || parsed === null) {
		return undefined;
	}

	// Safe: both fields stay `unknown` until the checks below narrow them.
	const { chore, at } = parsed as { chore?: unknown; at?: unknown };

	if (typeof chore !== "string" || !CHORES.includes(chore) || typeof at !== "number") {
		return undefined;
	}

	return { type: chore, t: at - start, data: {} };
}
