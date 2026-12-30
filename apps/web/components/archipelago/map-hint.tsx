"use client";

import { cn } from "@workspace/design-system/lib/utils";
import { useEffect, useState } from "react";
import styles from "./archipelago.module.css";

const ARROWS = [
	{ key: "ArrowLeft", points: "M14 5 7 12l7 7M7 12h11" },
	{ key: "ArrowRight", points: "M10 5l7 7-7 7M17 12H6" },
];

/** Which arrow key is down now, to push its drawing down too. */
function usePressedArrow() {
	const [pressed, setPressed] = useState<string | null>(null);

	useEffect(() => {
		const press = ({ key }: KeyboardEvent) => key.startsWith("Arrow") && setPressed(key);
		const release = () => setPressed(null);
		addEventListener("keydown", press);
		addEventListener("keyup", release);
		// The key can be released in another window.
		addEventListener("blur", release);

		return () => {
			removeEventListener("keydown", press);
			removeEventListener("keyup", release);
			removeEventListener("blur", release);
		};
	}, []);

	return pressed;
}

/** What to do on the map, drawn like the controls of a game. */
export function MapHint({
	canPick,
	canSteer,
	canSwipe,
}: {
	canPick: boolean;
	canSteer: boolean;
	/** Where one Island shows at a time: there, a swipe and the arrows go to the next one. */
	canSwipe: boolean;
}) {
	const pressed = usePressedArrow();

	return (
		<div className="flex items-center gap-6 font-bold text-base">
			{canSwipe && (
				<p className={cn(styles.onTour, "items-center gap-2")}>
					<svg aria-hidden className="size-8" viewBox="0 0 32 32">
						<path
							d="M9 4 5 8l4 4M5 8h7M23 4l4 4-4 4M27 8h-7"
							fill="none"
							stroke="currentColor"
							strokeLinecap="round"
							strokeLinejoin="round"
							strokeWidth="2.500"
						/>
						<path
							d="M14 20V10a2 2 0 0 1 4 0v6l5 1.500a2.500 2.500 0 0 1 2 3L24 26a3 3 0 0 1-3 2.500h-4a4 4 0 0 1-3-1.500l-4.500-5a1.800 1.800 0 0 1 2.500-2.500z"
							className="fill-float stroke-on-float"
							strokeLinejoin="round"
							strokeWidth="2.500"
						/>
					</svg>
					Swipe
				</p>
			)}
			{canPick && (
				<p className="flex items-center gap-2">
					<svg aria-hidden className="size-8" viewBox="0 0 32 32">
						<path
							d="M12 3v3M4 11h3M6 5l2 2M18 5l-2 2"
							fill="none"
							stroke="currentColor"
							strokeLinecap="round"
							strokeWidth="2.500"
						/>
						<path
							d="M10 10 27 17 19.500 20 16.500 28z"
							className="fill-float stroke-on-float"
							strokeLinejoin="round"
							strokeWidth="2.500"
						/>
					</svg>
					Pick an island
				</p>
			)}
			{canSteer && (
				<p className={cn(canSwipe && styles.offTour, "hidden items-center gap-2 md:flex")}>
					<span className="sr-only">Arrow keys:</span>
					{ARROWS.map(({ key, points }) => (
						<kbd
							aria-hidden
							className={cn(
								"flex size-8 items-center justify-center rounded-control border-2 border-on-float text-on-float transition duration-150 ease-out",
								pressed === key ? "translate-y-1 bg-action" : "border-b-4 bg-float",
							)}
							key={key}
						>
							<svg
								className="size-6"
								fill="none"
								stroke="currentColor"
								strokeLinecap="round"
								strokeLinejoin="round"
								strokeWidth="3"
								viewBox="0 0 24 24"
							>
								<path d={points} />
							</svg>
						</kbd>
					))}
					Fly the plane
				</p>
			)}
		</div>
	);
}
