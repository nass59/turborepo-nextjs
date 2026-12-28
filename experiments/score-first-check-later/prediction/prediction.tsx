"use client";

import { ActionButton } from "@workspace/design-system/components/action-button";
import {
	Prediction as Frame,
	type usePrediction,
} from "@workspace/design-system/components/prediction";
import { Verdict } from "@workspace/design-system/components/question";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { NAMES } from "../try-it/events";

/** What the heart that shows a guess first could do when the server refuses. */
const GUESSES = [
	{ id: "stays", text: "It changes, and stays changed" },
	{ id: "back", text: "It changes, then goes back" },
	{ id: "never", text: "It doesn't change at all" },
] as const;

type Guess = (typeof GUESSES)[number]["id"];

export const RIGHT: Guess = "back";

type PredictionProps = {
	prediction: ReturnType<typeof usePrediction<Guess>>;
	/** A heart still waits for the server: it can't be pressed yet. */
	waiting: boolean;
	/** Makes the server refuse, and presses both hearts. */
	onWatch: () => void;
};

/** The answer comes only once the visitor has seen it happen on the hearts above. */
export function Prediction({ prediction, waiting, onWatch }: PredictionProps) {
	function watch() {
		prediction.ask();
		onWatch();
	}

	return (
		<Frame
			action={
				<ActionButton disabled={waiting} onClick={watch}>
					{prediction.guess ? "Make it refuse, and watch" : "Skip the guess, and watch"}
				</ActionButton>
			}
			guesses={GUESSES}
			prediction={prediction}
			question={`You press both hearts, and the server says no. What does “${NAMES.guesses}” do?`}
			title="What if the server refuses?"
		>
			{prediction.isAnswered && (
				<Stack gap={2}>
					<Verdict verdict={prediction.verdict}>
						The heart changed at once, then went back when the server refused.
					</Verdict>
					<Text>
						React shows a guess only while the code that asks the server is running. The server said
						no, so nothing was saved, and the heart shows the real state again.
					</Text>
				</Stack>
			)}
		</Frame>
	);
}
