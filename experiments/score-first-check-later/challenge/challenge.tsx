"use client";

import { ActionButton } from "@workspace/design-system/components/action-button";
import { useSlowTime } from "@workspace/design-system/components/bottom-bar";
import { Card } from "@workspace/design-system/components/card";
import { ChoiceButton, ChoiceGroup } from "@workspace/design-system/components/choice-button";
import { Code } from "@workspace/design-system/components/code";
import { CodeLines } from "@workspace/design-system/components/code-lines";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { type ReactNode, startTransition, useId, useState } from "react";
import { LikeButton as SavingButton } from "../try-it/guesses";
import { saveLike } from "../try-it/save-like";
import { LikeButton as BrokenButton } from "./buttons/broken";
import { LikeButton as LateButton } from "./buttons/late";
import { LikeButton as LongerButton } from "./buttons/longer";
import { LikeButton as NoGuessButton } from "./buttons/no-guess";
import { BROKEN_PRESS, REPAIRS, type RepairId, RIGHT, repairOf } from "./repairs";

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
	tested: { text: "The server said yes.", tone: "confirmed" },
	failed: { text: "The request failed, so nothing was saved. Press again.", tone: "refused" },
} as const;

type Test = {
	/** Counts the visitor's choices: each one starts with a new heart, and forgets the press of the one before. */
	attempt: number;
	repair: RepairId | null;
	/** `tested`: the server said yes, and the heart shows what it will keep showing. */
	step: keyof typeof NOTES;
};

/** The button as the visitor repaired it, and how far its last press is. */
function useTest(onRepaired: () => void) {
	const slower = useSlowTime();
	const [test, setTest] = useState<Test>({ attempt: 0, repair: null, step: "ready" });
	const { attempt, repair, step } = test;

	const report = (now: Test["step"]) =>
		setTest((latest) => (latest.attempt === attempt ? { ...latest, step: now } : latest));

	async function save() {
		const { ok } = await saveLike(slower, false).catch(() => ({ ok: false }));
		report(ok ? "answered" : "failed");

		if (ok) {
			// React shows this together with the end of the press: when the guess is dropped, not when the server answers.
			startTransition(() => {
				report("tested");

				if (repair === RIGHT) {
					onRepaired();
				}
			});
		}

		return { ok };
	}

	return {
		...test,
		choose: (chosen: RepairId) => setTest({ attempt: attempt + 1, repair: chosen, step: "ready" }),
		heart: {
			save,
			waiting: step === "checking" || step === "answered",
			onStart: () => report("checking"),
		},
	};
}

type ChallengeProps = {
	id: string;
	/** Rendered once the button is repaired or the solution shown: the site then records it as Finished. */
	finished: ReactNode;
};

/** CONTEXT.md: Challenge. A like that disappears although the server said yes, and four changes to try on it. */
export function Challenge({ id, finished }: ChallengeProps) {
	const [isFinished, setFinished] = useState(false);
	const [solutionShown, setSolutionShown] = useState(false);
	const { attempt, repair, step, choose, heart } = useTest(() => setFinished(true));
	const question = useId();
	const LikeButton = repair ? BUTTONS[repair] : BrokenButton;

	function showSolution() {
		choose(RIGHT);
		setSolutionShown(true);
		setFinished(true);
	}

	return (
		<div className="scroll-mt-6" id={id}>
			<Card runs="In your browser">
				<Stack gap={6}>
					<Stack gap={2}>
						<Text size="heading">Can you repair this button?</Text>
						<Text>
							The server says yes, and the like still disappears. Press the heart to see it, then
							choose a change and press again.
						</Text>
					</Stack>
					<div className="grid gap-6 md:grid-cols-2">
						<Stack>
							<LikeButton
								{...heart}
								key={attempt}
								name="The button to repair"
								onIgnored={() => {}}
								onShown={() => {}}
								ref={null}
							/>
							{/* Room for the longest verdict, so that the changes to choose from don't move on a phone. */}
							<div className="min-h-40 lg:min-h-32" role="status">
								<Stack gap={2}>
									<Text tone={NOTES[step].tone}>{NOTES[step].text}</Text>
									<Verdict
										repair={repair}
										solutionShown={solutionShown}
										tested={step === "tested"}
									/>
								</Stack>
							</div>
						</Stack>
						<Stack>
							<Text as="h3" id={question}>
								<strong>What would you change?</strong>
							</Text>
							<ChoiceGroup
								aria-labelledby={question}
								// as: the choices below only hold these values.
								onValueChange={(value) => choose(value as RepairId)}
								value={repair}
							>
								{REPAIRS.map(({ id: value, text }) => (
									<ChoiceButton key={value} value={value}>
										{text}
									</ChoiceButton>
								))}
							</ChoiceGroup>
						</Stack>
					</div>
					<Press repair={repair} />
					<Help onShowSolution={showSolution} />
				</Stack>
			</Card>
			{isFinished && finished}
		</div>
	);
}

type VerdictProps = { repair: RepairId | null; tested: boolean; solutionShown: boolean };

/** What the press showed, and why. The solution explains itself before it is pressed. */
function Verdict({ repair, tested, solutionShown }: VerdictProps) {
	const chosen = repairOf(repair);

	if (!tested) {
		return (
			solutionShown &&
			chosen?.id === RIGHT && (
				<Text>
					<strong>The solution:</strong> {chosen.why}
				</Text>
			)
		);
	}

	if (!chosen) {
		return (
			<Text>
				<strong>And the like is gone.</strong> Nothing refused it. Which change keeps it?
			</Text>
		);
	}

	return (
		<Text>
			<strong>{chosen.verdict}</strong> {chosen.why}
		</Text>
	);
}

/** The code the heart runs now, with what the visitor's choice changed in it. */
function Press({ repair }: { repair: RepairId | null }) {
	const press = repairOf(repair)?.press ?? BROKEN_PRESS;

	return (
		<Stack gap={2}>
			<Text as="h3">
				<strong>What a press runs{repair && ", with your change"}</strong>
			</Text>
			<CodeLines changedFrom={BROKEN_PRESS} code={press} />
		</Stack>
	);
}

function Help({ onShowSolution }: { onShowSolution: () => void }) {
	const [hintShown, setHintShown] = useState(false);
	const hint = useId();

	return (
		<Stack>
			<Stack row>
				<ActionButton
					aria-controls={hint}
					aria-expanded={hintShown}
					onClick={() => setHintShown(!hintShown)}
					quiet
				>
					Hint
				</ActionButton>
				<ActionButton onClick={onShowSolution} quiet>
					Show the solution
				</ActionButton>
			</Stack>
			<div hidden={!hintShown} id={hint}>
				<Text>
					When the action ends, React drops the guess and shows <Code>liked</Code> again. In the
					broken button, what does <Code>liked</Code> say at that moment?
				</Text>
			</div>
		</Stack>
	);
}
