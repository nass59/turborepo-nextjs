import type { KeyChoice, PressTrace } from "./try-it/events";

/** The line of the Demo behind an event. What React did with a box comes from the key the list had at that press. */
export function quoteOf(
	{ type }: PressTrace[number],
	key: KeyChoice,
	quotes: Record<string, string> = {},
): string | undefined {
	return quotes[type === "pressed" ? type : key];
}
