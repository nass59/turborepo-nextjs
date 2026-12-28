"use client";

import { Card } from "@workspace/design-system/components/card";
import { type Choice, Question, Reply } from "@workspace/design-system/components/question";
import { Stack } from "@workspace/design-system/components/stack";
import { type Asked, hasSeenAnswer, verdictOn } from "@workspace/design-system/lib/prediction";
import { type ReactNode, useState } from "react";

/** The visitor's guess, and whether they have seen the answer since. `seen`: how many times it has happened so far. */
export function usePrediction<Guess extends string>(right: Guess, seen: number) {
	const [asked, setAsked] = useState<Asked<Guess>>();
	const guess = asked?.guess ?? null;

	return {
		guess,
		hasAsked: asked !== undefined,
		isAnswered: hasSeenAnswer(asked, seen),
		verdict: verdictOn(guess, right),
		choose: (next: Guess) => setAsked({ guess: next, seen }),
		/** Asks to see the answer, with the guess made or without one. */
		ask: () => setAsked({ guess, seen }),
	};
}

type PredictionProps<Guess extends string> = {
	title: string;
	question: string;
	guesses: readonly Choice<Guess>[];
	prediction: Pick<ReturnType<typeof usePrediction<Guess>>, "guess" | "choose">;
	/** The button that makes the answer happen. */
	action: ReactNode;
	/** The reply. Keep the answer back until `isAnswered`: the visitor sees it happen first. */
	children: ReactNode;
};

/** CONTEXT.md: Prediction. */
export function Prediction<Guess extends string>(props: PredictionProps<Guess>) {
	const { title, question, guesses, prediction, action, children } = props;

	return (
		<Card>
			<Stack gap={6}>
				<Question
					choices={guesses}
					chosen={prediction.guess}
					onChoose={prediction.choose}
					question={question}
					title={title}
				/>
				<Stack row>{action}</Stack>
				<Reply>{children}</Reply>
			</Stack>
		</Card>
	);
}
