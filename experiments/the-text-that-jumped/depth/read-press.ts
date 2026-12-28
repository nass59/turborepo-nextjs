import { KEY_WORDS, quoted } from "../timeline/read-timeline";
import type { PressTrace } from "../try-it/events";

/** Where the first note of the list went at a press, or undefined if no box had one. O(n) in boxes; at most 11. */
export function noteIn([press, ...boxes]: PressTrace): string | undefined {
	for (const event of boxes) {
		if (event.type === "created" || !event.data.before.note) {
			continue;
		}

		const { before } = event.data;
		const start = `With ${KEY_WORDS[press.data.key]}, ${quoted(before.note)}`;

		if (event.type === "removed") {
			return `${start} disappeared.`;
		}

		const { name } = event.data.after;

		return name === before.name
			? `${start} stayed beside ${name}.`
			: `${start} moved from ${before.name} to ${name}.`;
	}

	return undefined;
}
