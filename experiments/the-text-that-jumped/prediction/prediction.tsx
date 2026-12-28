"use client";

import { ActionButton } from "@workspace/design-system/components/action-button";
import { JumpLink } from "@workspace/design-system/components/jump-link";
import { Prediction as Frame, usePrediction } from "@workspace/design-system/components/prediction";
import { Verdict } from "@workspace/design-system/components/question";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { TRY_IT } from "../parts";
import { type Recorder, usePicked, useRandomPresses } from "../try-it/recorder";

/** What the note could do when a row is added and the key is a random number. */
const GUESSES = [
	{ id: "stays", text: "It stays beside the same name" },
	{ id: "moves", text: "It moves to another name" },
	{ id: "disappears", text: "It disappears" },
] as const;

type Guess = (typeof GUESSES)[number]["id"];

type PredictionProps = {
	recorder: Recorder;
	/** Puts the list back, with a random number as the key. */
	onPickRandom: () => void;
};

/**
 * The answer comes only once the visitor has seen it happen on the list above. It follows the recorder by itself: state
 * in a parent of the list would render the list again, and lose its notes.
 */
export function Prediction({ recorder, onPickRandom }: PredictionProps) {
	const prediction = usePrediction<Guess>("disappears", useRandomPresses(recorder));
	const isReady = usePicked(recorder) === "random";

	function tryIt() {
		prediction.ask();
		onPickRandom();
	}

	return (
		<Frame
			action={
				<ActionButton onClick={tryIt}>
					{prediction.guess ? "Choose a random number, and try" : "Skip the guess, and try"}
				</ActionButton>
			}
			guesses={GUESSES}
			prediction={prediction}
			question="You type a note, then add a row on top. What happens to the note?"
			title="What if the key is a random number?"
		>
			{prediction.isAnswered && <Answer verdict={prediction.verdict} />}
			{prediction.hasAsked && isReady && !prediction.isAnswered && <NowTry />}
		</Frame>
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

function Answer({ verdict }: { verdict: string | undefined }) {
	return (
		<Stack gap={2}>
			<Verdict verdict={verdict}>The note disappeared, and so did every other one.</Verdict>
			<Text>
				Each time React draws the list, every row gets a new number. React finds none of the old
				keys, so it removes every box and creates empty ones.
			</Text>
		</Stack>
	);
}
