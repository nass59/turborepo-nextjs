import { type RefObject, useEffect } from "react";
import { rememberTitle } from "./title-seen";

/** What waits for the title comes last: once it is there, the opening is over (archipelago.module.css). */
const isLast = (animationName: string) => animationName.includes("title-after");

/** On a slow connection, the opening can end before React starts to listen. */
const hasEnded = (map: HTMLElement) =>
	map
		.getAnimations({ subtree: true })
		.some(
			(animation) =>
				animation instanceof CSSAnimation &&
				isLast(animation.animationName) &&
				animation.playState === "finished",
		);

/** The title opens in the middle of the map, once per visit. Any key or press ends it at once. */
export function useTitleOpening(map: RefObject<HTMLElement | null>) {
	useEffect(() => {
		const listening = new AbortController();
		const { signal } = listening;

		const end = (event: AnimationEvent) => {
			if (isLast(event.animationName)) {
				rememberTitle();
			}
		};

		addEventListener("pointerdown", rememberTitle, { signal });
		addEventListener("keydown", rememberTitle, { signal });
		map.current?.addEventListener("animationend", end, { signal });

		if (map.current && hasEnded(map.current)) {
			rememberTitle();
		}

		return () => listening.abort();
	}, [map]);
}
