"use client";

import { ActionButton } from "@workspace/design-system/components/action-button";
import { useSlowTime } from "@workspace/design-system/components/bottom-bar";
import { Card } from "@workspace/design-system/components/card";
import { Stack } from "@workspace/design-system/components/stack";
import { SwitchField } from "@workspace/design-system/components/switch-field";
import { Text } from "@workspace/design-system/components/text";
import { type ReactNode, type Ref, useImperativeHandle, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { type Answer, NAMES, type Side } from "./events";
import { LikeButton as GuessingButton } from "./guesses";
import type { LikeButtonProps } from "./heart";
import type { Recorder, Shown } from "./recorder";
import { saveLike } from "./save-like";
import { SERVER_WAIT } from "./server-wait";
import { LikeButton as WaitingButton } from "./waits";

type Status = "ready" | "waiting" | Answer;

const HALVES = {
	waits: {
		LikeButton: WaitingButton,
		notes: {
			ready: "Press the heart.",
			waiting: "Waiting. Nothing has changed yet.",
			confirmed: "Saved by the server.",
			refused: "Refused. Nothing changed.",
			failed: "Not saved. Nothing changed.",
		},
	},
	guesses: {
		LikeButton: GuessingButton,
		notes: {
			ready: "Press the heart.",
			waiting: "Changed at once. The server is still checking.",
			confirmed: "Saved by the server.",
			refused: "Refused. The heart went back.",
			failed: "Not saved. The heart went back.",
		},
	},
};

const TONES = {
	ready: "quiet",
	waiting: "waiting",
	confirmed: "confirmed",
	refused: "refused",
	failed: "refused",
} as const;

/** Time to reach the hearts and look at them before they change, in ms. */
const BEFORE_PRESS = 900;

/** Between two quick presses, in ms: a fast double press, well before the server answers. */
const BETWEEN_PRESSES = 100;

const REDUCED = "(prefers-reduced-motion: reduce)";

export type TryItHandle = {
	/** Brings the hearts on the screen, sets whether the server refuses, and presses both. */
	watch: (options: { refuse: boolean }) => void;
	/** Presses one heart, then quickly the same one or the other, where they are. Does nothing while a heart waits. */
	pressQuickly: (first: Side, second: Side) => void;
};

type TryItProps = {
	recorder: Recorder;
	ref?: Ref<TryItHandle>;
	/** Shown beside "Press both hearts". */
	children?: ReactNode;
};

/** The two like buttons, side by side, and the server they both ask. Each press goes to the recorder. */
export function TryIt({ recorder, ref, children }: TryItProps) {
	const slower = useSlowTime();
	const [refuse, setRefuse] = useState(false);
	// "Press both hearts" is about to be pressed for the visitor: until then, nothing else can be.
	const [pressingSoon, setPressingSoon] = useState(false);
	const [status, setStatus] = useState<Record<Side, Status>>({ waits: "ready", guesses: "ready" });
	const waitsHeart = useRef<HTMLButtonElement>(null);
	const guessesHeart = useRef<HTMLButtonElement>(null);
	const bothButton = useRef<HTMLButtonElement>(null);
	const hearts = useRef<HTMLDivElement>(null);
	const nextPress = useRef<number>(undefined);
	// The request both hearts await, while "Press both hearts" presses them.
	const sharedRequest = useRef<Promise<Answer>>(null);

	const report = (side: Side, now: Status) => setStatus((all) => ({ ...all, [side]: now }));
	const busy = pressingSoon || status.waits === "waiting" || status.guesses === "waiting";

	/** One request, for one heart or for both. */
	async function ask(sides: Side[]): Promise<Answer> {
		recorder.asked(sides);
		const { answer, worked } = await saveLike(slower, refuse).then(
			({ ok, worked }) => ({ answer: ok ? "confirmed" : "refused", worked }) as const,
			() => ({ answer: "failed", worked: undefined }) as const,
		);
		recorder.answered(sides, answer, slower, worked);

		return answer;
	}

	/** What each half needs to press its heart and to say what happens to it. */
	const half = (side: Side) => ({
		side,
		status: status[side],
		waiting: pressingSoon || status[side] === "waiting",
		onStart: (liked: boolean) => {
			recorder.pressed(side, liked);
			report(side, "waiting");
		},
		onIgnored: () => recorder.ignored(side),
		onShown: (heart: Shown) => recorder.shown(side, heart),
		save: async () => {
			const answer = await (sharedRequest.current ?? ask([side]));
			report(side, answer);

			return { ok: answer === "confirmed" };
		},
	});

	function pressBoth() {
		// One request: Next.js sends Server Actions one at a time, so a second one would wait for the first.
		sharedRequest.current = ask(["waits", "guesses"]);
		waitsHeart.current?.click();
		guessesHeart.current?.click();
		sharedRequest.current = null;
	}

	function pressAgain() {
		const failedHeart = status.waits === "failed" ? waitsHeart : guessesHeart;
		const bothFailed = status.waits === "failed" && status.guesses === "failed";
		const pressed = (bothFailed ? bothButton : failedHeart).current;

		// "Try again" goes away once pressed: the keyboard's place moves to what it presses.
		pressed?.focus();
		pressed?.click();
	}

	useImperativeHandle(ref, () => ({
		watch({ refuse: refuses }) {
			setRefuse(refuses);
			setPressingSoon(true);
			hearts.current?.scrollIntoView({
				block: "start",
				behavior: matchMedia(REDUCED).matches ? "auto" : "smooth",
			});

			// Asked twice, it presses once. The button is pressed, not `pressBoth`: by then, it knows what the server will say.
			window.clearTimeout(nextPress.current);
			nextPress.current = window.setTimeout(() => {
				// At once: the hearts must work again before they are pressed.
				flushSync(() => setPressingSoon(false));
				bothButton.current?.click();
			}, BEFORE_PRESS);
		},

		pressQuickly(first, second) {
			if (busy) {
				return;
			}

			const buttons = { waits: waitsHeart, guesses: guessesHeart };

			buttons[first].current?.click();
			window.setTimeout(() => buttons[second].current?.click(), BETWEEN_PRESSES);
		},
	}));

	return (
		<Stack gap={6}>
			<div className="grid scroll-mt-6 grid-cols-2 gap-3 md:gap-6" data-thumbnail ref={hearts}>
				<Half {...half("waits")} ref={waitsHeart} />
				<Half {...half("guesses")} ref={guessesHeart} />
			</div>
			<Stack row>
				<ActionButton disabled={busy} onClick={pressBoth} ref={bothButton}>
					Press both hearts
				</ActionButton>
				<Failure
					failed={status.waits === "failed" || status.guesses === "failed"}
					onRetry={pressAgain}
				/>
				{children}
			</Stack>
			<Server onRefuseChange={setRefuse} refuse={refuse} slower={slower} />
		</Stack>
	);
}

type HalfProps = Omit<LikeButtonProps, "name"> & { side: Side; status: Status };

/** One like button in its card, with a line that says what the server is doing. */
function Half({ side, status, ...button }: HalfProps) {
	const { LikeButton, notes } = HALVES[side];
	const name = NAMES[side];

	return (
		<Card runs="In your browser">
			<Stack>
				<Text as="h2" size="heading">
					{name}
				</Text>
				<LikeButton {...button} name={name} />
				{/* Room for the longest note, so that the page never moves under the pointer. */}
				<div className="min-h-18 md:min-h-12" role="status">
					<span className="sr-only">{name}: </span>
					<Text as="span" tone={TONES[status]}>
						{notes[status]}
					</Text>
				</div>
			</Stack>
		</Card>
	);
}

/** Says that nothing was saved, and offers to press the same thing again. */
function Failure({ failed, onRetry }: { failed: boolean; onRetry: () => void }) {
	return (
		<>
			{/* Always there: a screen reader only hears a message that appears in a region it already knows. */}
			<div role="status">
				{failed && <Text tone="refused">The request failed, so nothing was saved.</Text>}
			</div>
			{failed && <ActionButton onClick={onRetry}>Try again</ActionButton>}
		</>
	);
}

type ServerProps = { slower: number; refuse: boolean; onRefuseChange: (refuse: boolean) => void };

/** What the server does, and the way to make it refuse. It says that its wait is a Stand-in. */
function Server({ slower, refuse, onRefuseChange }: ServerProps) {
	return (
		<Card runs="On the server">
			<Stack>
				<Text size="heading">The server</Text>
				<Text>
					It is real, but its wait is not: it pauses for {duration(SERVER_WAIT * slower)} in place
					of a database. It stores nothing.
				</Text>
				<SwitchField checked={refuse} onCheckedChange={onRefuseChange}>
					The server refuses
				</SwitchField>
			</Stack>
		</Card>
	);
}

const duration = (ms: number) => (ms < 1000 ? `${ms} ms` : `${ms / 1000} s`);
