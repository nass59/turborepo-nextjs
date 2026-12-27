"use client";

import { useSlowTime } from "@workspace/design-system/components/bottom-bar";
import { Card } from "@workspace/design-system/components/card";
import { Stack } from "@workspace/design-system/components/stack";
import { SwitchField } from "@workspace/design-system/components/switch-field";
import { Text } from "@workspace/design-system/components/text";
import { type ComponentProps, useRef, useState } from "react";
import { LikeButton as GuessingButton } from "./guesses";
import type { LikeButtonProps } from "./heart";
import { saveLike } from "./save-like";
import { SERVER_WAIT } from "./server-wait";
import { LikeButton as WaitingButton } from "./waits";

type Side = "waits" | "guesses";
type Answer = "saved" | "refused" | "failed";
type Status = "ready" | "waiting" | Answer;

const SIDES = {
	waits: {
		name: "Waits for the server",
		LikeButton: WaitingButton,
		notes: {
			ready: "Press the heart.",
			waiting: "Waiting. Nothing has changed yet.",
			saved: "Saved by the server.",
			refused: "Refused. Nothing changed.",
			failed: "Not saved. Nothing changed.",
		},
	},
	guesses: {
		name: "Shows a guess first",
		LikeButton: GuessingButton,
		notes: {
			ready: "Press the heart.",
			waiting: "Changed at once. The server is still checking.",
			saved: "Saved by the server.",
			refused: "Refused. The heart went back.",
			failed: "Not saved. The heart went back.",
		},
	},
};

const TONES = {
	ready: "quiet",
	waiting: "waiting",
	saved: "confirmed",
	refused: "refused",
	failed: "refused",
} as const;

/** The two like buttons, side by side, and the server they both ask. */
export function TryIt() {
	const slower = useSlowTime();
	const [refuse, setRefuse] = useState(false);
	const [status, setStatus] = useState<Record<Side, Status>>({ waits: "ready", guesses: "ready" });
	const waitsHeart = useRef<HTMLButtonElement>(null);
	const guessesHeart = useRef<HTMLButtonElement>(null);
	const bothButton = useRef<HTMLButtonElement>(null);
	// The request both hearts await, while "Press both hearts" presses them.
	const sharedRequest = useRef<Promise<Answer>>(null);

	const report = (side: Side, now: Status) => setStatus((all) => ({ ...all, [side]: now }));
	const anyWaiting = status.waits === "waiting" || status.guesses === "waiting";

	const ask = (): Promise<Answer> =>
		saveLike(slower, refuse).then(
			({ ok }) => (ok ? "saved" : "refused"),
			() => "failed",
		);

	async function save(side: Side) {
		const answer = await (sharedRequest.current ?? ask());
		report(side, answer);

		return { ok: answer === "saved" };
	}

	function pressBoth() {
		if (anyWaiting) {
			return;
		}

		// One request: Next.js sends Server Actions one at a time, so a second one would wait for the first.
		sharedRequest.current = ask();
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

	return (
		<Stack gap={6}>
			<div className="grid grid-cols-2 gap-3 md:gap-6">
				<Half
					onStart={() => report("waits", "waiting")}
					ref={waitsHeart}
					save={() => save("waits")}
					side="waits"
					status={status.waits}
				/>
				<Half
					onStart={() => report("guesses", "waiting")}
					ref={guessesHeart}
					save={() => save("guesses")}
					side="guesses"
					status={status.guesses}
				/>
			</div>
			<Stack row>
				<ActionButton aria-disabled={anyWaiting} onClick={pressBoth} ref={bothButton}>
					Press both hearts
				</ActionButton>
				<Failure
					failed={status.waits === "failed" || status.guesses === "failed"}
					onRetry={pressAgain}
				/>
			</Stack>
			<Server onRefuseChange={setRefuse} refuse={refuse} slower={slower} />
		</Stack>
	);
}

type HalfProps = Pick<LikeButtonProps, "save" | "onStart" | "ref"> & { side: Side; status: Status };

/** One like button in its card, with a line that says what the server is doing. */
function Half({ side, status, ...button }: HalfProps) {
	const { name, LikeButton, notes } = SIDES[side];

	return (
		<Card runs="In your browser">
			<Stack>
				<Text as="h2" size="heading">
					{name}
				</Text>
				<LikeButton {...button} name={name} waiting={status === "waiting"} />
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

function ActionButton(props: Omit<ComponentProps<"button">, "className" | "type">) {
	return (
		<button
			{...props}
			className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-control border-2 border-on-action bg-action px-6 font-semibold text-base text-on-action outline-none outline-focus transition duration-150 ease-out focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-solid motion-safe:active:scale-98 aria-disabled:cursor-default aria-disabled:border-line aria-disabled:bg-soft aria-disabled:text-quiet"
			type="button"
		/>
	);
}
