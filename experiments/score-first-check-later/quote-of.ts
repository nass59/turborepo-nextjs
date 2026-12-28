import type { LikeEvent } from "./try-it/events";

/** The name of the quote behind an event. Each heart shows the server's decision with a line of its own file. */
function quoteName(event: LikeEvent): string {
	switch (event.type) {
		case "confirmed":
		case "refused":
			return "answered";
		case "left":
		case "waited":
			return "asked";
		case "settled":
			return `settled-${event.data.side}`;
		default:
			return event.type;
	}
}

/** The line of the Demo behind an event. */
export const quoteOf = (
	event: LikeEvent,
	quotes: Record<string, string> = {},
): string | undefined => quotes[quoteName(event)];
