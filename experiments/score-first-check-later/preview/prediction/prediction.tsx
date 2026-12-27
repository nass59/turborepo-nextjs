"use client";

import { Card } from "@workspace/design-system/components/card";
import { ChoiceButton, ChoiceGroup } from "@workspace/design-system/components/choice-button";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { useId, useState } from "react";
import { ActionButton } from "../action-button";
import { NAMES } from "../try-it/events";
import { GUESSES, type Guess, hasSeenAnswer, verdictOn } from "./guess";

/** What the visitor asked, and whether they have seen the answer happen. `refusals`: how many they saw so far. */
export function usePrediction(refusals: number) {
	const [asked, setAsked] = useState<Parameters<typeof hasSeenAnswer>[0]>();

	return {
		guess: asked?.guess ?? null,
		answered: hasSeenAnswer(asked, refusals),
		ask: (guess: Guess | null) => setAsked({ guess, refusals }),
	};
}

type PredictionProps = ReturnType<typeof usePrediction> & {
	id: string;
	/** A heart still waits for the server: it can't be pressed yet. */
	waiting: boolean;
	/** Makes the server refuse, and presses both hearts. */
	onWatch: () => void;
};

/** CONTEXT.md: Prediction. The answer comes only once the visitor has seen it happen on the hearts above. */
export function Prediction({ id, guess, answered, ask, waiting, onWatch }: PredictionProps) {
	const question = useId();

	function watch() {
		if (waiting) {
			return;
		}

		ask(guess);
		onWatch();
	}

	return (
		<div className="scroll-mt-6" id={id}>
			<Card>
				<Stack gap={6}>
					<Stack gap={2}>
						<Text size="heading">What if the server refuses?</Text>
						<Text id={question}>
							You press both hearts, and the server says no. What does “{NAMES.guesses}” do?
						</Text>
					</Stack>
					<ChoiceGroup
						aria-labelledby={question}
						// as: the choices below only hold these values.
						onValueChange={(value) => ask(value as Guess)}
						value={guess}
					>
						{GUESSES.map(({ value, text }) => (
							<ChoiceButton key={value} value={value}>
								{text}
							</ChoiceButton>
						))}
					</ChoiceGroup>
					<Stack row>
						<ActionButton aria-disabled={waiting} onClick={watch}>
							{guess ? "Make it refuse, and watch" : "Skip the guess, and watch"}
						</ActionButton>
					</Stack>
					{/* Always there: a screen reader only hears a message that appears in a region it already knows. */}
					<div role="status">{answered && <Answer guess={guess} />}</div>
				</Stack>
			</Card>
		</div>
	);
}

function Answer({ guess }: { guess: Guess | null }) {
	const verdict = verdictOn(guess);

	return (
		<Stack gap={2}>
			<Text>
				{verdict && <strong>{verdict} </strong>}
				The heart changed at once, then went back when the server refused.
			</Text>
			<Text>
				React shows a guess only while the code that asks the server is running. The server said no,
				so nothing was saved, and the heart shows the real state again.
			</Text>
		</Stack>
	);
}
