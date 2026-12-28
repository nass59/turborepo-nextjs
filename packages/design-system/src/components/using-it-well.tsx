"use client";

import { Question, Reply, Verdict } from "@workspace/design-system/components/question";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { type ReactNode, useState } from "react";

type Place = "first" | "second";

export type Case = {
	/** A real situation. Each one is different. */
	text: string;
	choices: Record<Place, string>;
	best: Place;
	/** The first words about the other choice. */
	otherwise: string;
	why: string;
};

type UsingItWellProps = {
	/** What the visitor decides in each case. */
	question: string;
	cases: readonly Case[];
	/** What to remember, shown once every case is decided. */
	children: ReactNode;
};

/** CONTEXT.md: Depth. Real cases, where the visitor decides and reads why. */
export function UsingItWell({ question, cases, children }: UsingItWellProps) {
	const [decisions, setDecisions] = useState<Record<string, Place>>({});
	const allDecided = cases.every(({ text }) => decisions[text]);

	return (
		<Stack gap={6}>
			<Text>{question}</Text>
			<div className="grid gap-8 md:grid-cols-2">
				{cases.map((listed) => (
					<Decision
						chosen={decisions[listed.text] ?? null}
						key={listed.text}
						listed={listed}
						onChoose={(place) => setDecisions((all) => ({ ...all, [listed.text]: place }))}
					/>
				))}
			</div>
			<Reply>{allDecided && <Verdict verdict="To sum up:">{children}</Verdict>}</Reply>
		</Stack>
	);
}

type DecisionProps = { listed: Case; chosen: Place | null; onChoose: (place: Place) => void };

function Decision({ listed, chosen, onChoose }: DecisionProps) {
	const { text, choices, best, otherwise, why } = listed;

	return (
		<Stack gap={2}>
			<Question
				choices={[
					{ id: "first", text: choices.first },
					{ id: "second", text: choices.second },
				]}
				chosen={chosen}
				onChoose={onChoose}
				question={text}
			/>
			<Reply room="short">
				{chosen && <Verdict verdict={chosen === best ? "Good choice." : otherwise}>{why}</Verdict>}
			</Reply>
		</Stack>
	);
}
