import { type RefObject, useEffect } from "react";
import { rememberTitle } from "./title-seen";

/** The title opens in the middle of the map, once per visit. Any key or press ends it at once. */
export function useTitleOpening(map: RefObject<HTMLElement | null>) {
	useEffect(() => {
		const listening = new AbortController();
		const { signal } = listening;

		// What waits for the title comes last.
		const end = (event: AnimationEvent) => {
			if (event.animationName.includes("title-after")) {
				rememberTitle();
			}
		};

		addEventListener("pointerdown", rememberTitle, { signal });
		addEventListener("keydown", rememberTitle, { signal });
		map.current?.addEventListener("animationend", end, { signal });

		return () => listening.abort();
	}, [map]);
}
