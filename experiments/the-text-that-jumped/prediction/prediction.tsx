"use client";

import { ActionButton } from "@workspace/design-system/components/action-button";
import { Card } from "@workspace/design-system/components/card";
import { ChoiceButton, ChoiceGroup } from "@workspace/design-system/components/choice-button";
import { JumpLink } from "@workspace/design-system/components/jump-link";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { useId, useState } from "react";
import { TRY_IT } from "../parts";
import { type Recorder, usePicked, useRandomPresses } from "../try-it/recorder";
import { type Asked, GUESSES, type Guess, hasSeenAnswer, verdictOn } from "./guess";

type PredictionProps = {
	recorder: Recorder;
	/** Puts the list back, with a random number as the key. */
	onPickRandom: () => void;
};

/**
 * CONTEXT.md: Prediction. The answer comes only once the visitor has seen it happen on the list above. It follows the
 * recorder by itself: state in a parent of the list would render the list again, and lose its notes.
 */
export function Prediction({ recorder, onPickRandom }: PredictionProps) {
	const question = useId();
	const presses = useRandomPresses(recorder);
	const isReady = usePicked(recorder) === "random";
	const [asked, setAsked] = useState<Asked>();
	const isAnswered = hasSeenAnswer(asked, presses);
	const guess = asked?.guess ?? null;
	const ask = (next: Guess | null) => setAsked({ guess: next, presses });

	function tryIt() {
		ask(guess);
		onPickRandom();
	}

	return (
		<Card>
			<Stack gap={6}>
				<Stack gap={2}>
					<Text size="heading">What if the key is a random number?</Text>
					<Text id={question}>
						You type a note, then add a row on top. What happens to the note?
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
					<ActionButton onClick={tryIt}>
						{guess ? "Choose a random number, and try" : "Skip the guess, and try"}
					</ActionButton>
				</Stack>
				{/* Always there: a screen reader only hears a message that appears in a region it already knows. */}
				<div role="status">
					{isAnswered && <Answer guess={guess} />}
					{asked && isReady && !isAnswered && <NowTry />}
				</div>
			</Stack>
		</Card>
	);
}

/** The key is chosen: the rest is up to the visitor. */
function NowTry() {
	return (
		<Stack gap={2}>
			<Text>The key of the list is now a random number. Type a note, then add a row on top.</Text>
			<div>
				<JumpLink to={TRY_IT}>Go to the list</JumpLink>
			</div>
		</Stack>
	);
}

function Answer({ guess }: { guess: Guess | null }) {
	const verdict = verdictOn(guess);

	return (
		<Stack gap={2}>
			<Text>
				{verdict && <strong>{verdict} </strong>}
				The note disappeared, and so did every other one.
			</Text>
			<Text>
				Each time React draws the list, every row gets a new number. React finds none of the old
				keys, so it removes every box and creates empty ones.
			</Text>
		</Stack>
	);
}
