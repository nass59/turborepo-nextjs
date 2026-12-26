import { useEffect, useRef } from "react";

/** Keys that never move between Steps: someone is typing, or using a shortcut. */
function isTyping(event: KeyboardEvent) {
	const target = event.target instanceof HTMLElement ? event.target : null;

	if (event.metaKey || event.ctrlKey || event.altKey || target?.isContentEditable) {
		return true;
	}

	return ["INPUT", "TEXTAREA", "SELECT"].includes(target?.tagName ?? "");
}

/** The ← and → keys move to the previous and next Step, between 1 and `count`. */
export function useStepKeys(n: number, count: number, go: (to: number) => void) {
	// Where repeated key presses are heading, ahead of the URL catching up.
	const heading = useRef(n);

	useEffect(() => {
		heading.current = n;
	}, [n]);

	useEffect(() => {
		const onKey = (event: KeyboardEvent) => {
			// A control that handled the arrow key itself, like the Tag chips, keeps it.
			if (event.defaultPrevented || isTyping(event)) {
				return;
			}

			const delta = { ArrowRight: 1, ArrowLeft: -1 }[event.key];

			if (!delta) {
				return;
			}

			const to = Math.min(Math.max(heading.current + delta, 1), count);

			if (to === heading.current) {
				return;
			}

			heading.current = to;
			go(to);
		};

		window.addEventListener("keydown", onKey);

		return () => window.removeEventListener("keydown", onKey);
	});
}
