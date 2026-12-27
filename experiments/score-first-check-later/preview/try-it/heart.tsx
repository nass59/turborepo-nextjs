import { type Ref, useLayoutEffect } from "react";
import type { Shown } from "./recorder";

const LIKES = 128;

/** What the page gives a like button, whichever way it works. */
export type LikeButtonProps = {
	/** Asks the server. It never rejects: a request that fails answers `ok: false`, and the page says so. */
	save: () => Promise<{ ok: boolean }>;
	name: string;
	/** The server hasn't answered this heart yet, or the page is about to press it: it ignores another press. */
	waiting: boolean;
	/** Called just before the press. Not from `save`: in a transition, React would hold the update back. */
	onStart: (liked: boolean) => void;
	/** Called instead of `onStart` when the heart ignores a press. */
	onIgnored: () => void;
	/** Called each time React has changed the heart on the page, just before the browser paints it. */
	onShown: (heart: Shown) => void;
	ref: Ref<HTMLButtonElement>;
};

type HeartProps = Omit<LikeButtonProps, "save"> & { liked: boolean; onPress: () => void };

export function Heart({
	name,
	waiting,
	onStart,
	onIgnored,
	onShown,
	ref,
	liked,
	onPress,
}: HeartProps) {
	const likes = LIKES + (liked ? 1 : 0);

	useLayoutEffect(() => onShown({ liked, waiting }));

	function press() {
		if (waiting) {
			onIgnored();

			return;
		}

		onStart(liked);
		onPress();
	}

	return (
		<button
			aria-label={`${name}: like, ${likes} likes`}
			aria-pressed={liked}
			className="group flex w-full cursor-pointer flex-col items-center gap-2 rounded-panel border-2 border-quiet bg-surface p-4 text-text outline-none outline-focus transition duration-150 ease-out hover:border-on-action hover:bg-action hover:text-on-action focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-solid motion-safe:active:scale-98"
			onClick={press}
			ref={ref}
			type="button"
		>
			<HeartShape className="size-20 fill-none stroke-2 stroke-current group-aria-pressed:fill-current motion-safe:transition motion-safe:duration-300 motion-safe:ease-spring motion-safe:group-aria-pressed:scale-110 md:size-28" />
			<span className="font-extrabold font-title text-2xl tabular-nums md:text-4xl">{likes}</span>
		</button>
	);
}

export function HeartShape({ className }: { className: string }) {
	return (
		<svg aria-hidden className={className} viewBox="0 0 24 24">
			<path
				d="M12 20.5S3.5 15.4 3.5 9.3A4.6 4.6 0 0 1 12 6.9a4.6 4.6 0 0 1 8.5 2.4c0 6.1-8.5 11.2-8.5 11.2Z"
				strokeLinejoin="round"
			/>
		</svg>
	);
}
