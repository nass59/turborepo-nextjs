"use client";

import { useSlowTime } from "@workspace/design-system/components/bottom-bar";
import { Challenge as Frame, useChallenge } from "@workspace/design-system/components/challenge";
import { Code } from "@workspace/design-system/components/code";
import { Text } from "@workspace/design-system/components/text";
import { type ReactNode, startTransition, useState } from "react";
import { LikeButton as SavingButton } from "../try-it/guesses";
import { saveLike } from "../try-it/save-like";
import { LikeButton as BrokenButton } from "./buttons/broken";
import { LikeButton as LateButton } from "./buttons/late";
import { LikeButton as LongerButton } from "./buttons/longer";
import { LikeButton as NoGuessButton } from "./buttons/no-guess";
import { BROKEN, REPAIRS, type RepairId, RIGHT } from "./repairs";

const BUTTONS = {
	longer: LongerButton,
	late: LateButton,
	save: SavingButton,
	"no-guess": NoGuessButton,
};

const NOTES = {
	ready: { text: "Press the heart.", tone: "quiet" },
	checking: { text: "The server is checking.", tone: "waiting" },
	answered: { text: "The server said yes.", tone: "confirmed" },
	failed: { text: "The request failed, so nothing was saved. Press again.", tone: "refused" },
} as const;

type Step = keyof typeof NOTES;

/** The last press of this attempt's heart. Each attempt has a new heart, and forgets the press of the one before. */
function usePress(attempt: number, setTested: (tested: boolean) => void) {
	const slower = useSlowTime();
	const [press, setPress] = useState<{ attempt: number; step: Step }>({ attempt, step: "ready" });
	const step = press.attempt === attempt ? press.step : "ready";

	/** A press that ends after a newer attempt has started one of its own says nothing. */
	const report = (now: Step) =>
		setPress((latest) => (latest.attempt > attempt ? latest : { attempt, step: now }));

	function start() {
		report("checking");
		setTested(false);
	}

	async function save() {
		const { ok } = await saveLike(slower, false).catch(() => ({ ok: false }));
		report(ok ? "answered" : "failed");

		if (ok) {
			// React shows this together with the end of the press: when the guess is dropped, not when the server answers.
			startTransition(() => setTested(true));
		}

		return { ok };
	}

	return { step, start, save };
}

type ChallengeProps = { id: string; finished: ReactNode };

/** A like that disappears although the server said yes, and four changes to try on it. */
export function Challenge({ id, finished }: ChallengeProps) {
	const challenge = useChallenge<RepairId>(RIGHT);
	const { attempt, repair, tested, setTested } = challenge;
	const { step, start, save } = usePress(attempt, setTested);
	const LikeButton = repair ? BUTTONS[repair] : BrokenButton;
	const note = NOTES[step];

	return (
		<Frame
			broken={BROKEN}
			challenge={challenge}
			codeTitle="What a press runs"
			finished={finished}
			hint={
				<>
					When the action ends, React drops the guess and shows <Code>liked</Code> again. In the
					broken button, what does <Code>liked</Code> say at that moment?
				</>
			}
			id={id}
			note={<Text tone={note.tone}>{note.text}</Text>}
			question="What would you change?"
			repairs={REPAIRS}
			runs="In your browser"
			task="The server says yes, and the like still disappears. Press the heart to see it, then choose a change and press again."
			title="Can you repair this button?"
		>
			<LikeButton
				key={attempt}
				name="The button to repair"
				onIgnored={() => {}}
				onShown={() => {}}
				onStart={start}
				ref={null}
				save={save}
				waiting={step === "checking" || (step === "answered" && !tested)}
			/>
		</Frame>
	);
}
