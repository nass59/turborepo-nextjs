"use client";

import { ChoiceButton, ChoiceGroup } from "@workspace/design-system/components/choice-button";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { useId, useState } from "react";
import { allDecided, CASES, type Decisions, verdictOn } from "./cases";

/** CONTEXT.md: Depth. Four real cases, where the visitor decides which key to use. */
export function UsingItWell() {
	const [decisions, setDecisions] = useState<Decisions>({});

	return (
		<Stack gap={6}>
			<Text>Each of these four pages needs a decision about its key. What would you do?</Text>
			<div className="grid gap-8 md:grid-cols-2">
				{CASES.map((listed) => (
					<Decision
						choice={decisions[listed.id] ?? null}
						key={listed.id}
						listed={listed}
						onChoose={(choice) => setDecisions((all) => ({ ...all, [listed.id]: choice }))}
					/>
				))}
			</div>
			<div role="status">
				{allDecided(decisions) && (
					<Text>
						<strong>To sum up:</strong> use an id that stays with the row. The index is fine only
						when no row changes place. To start again with empty boxes, change the key on purpose.
					</Text>
				)}
			</div>
		</Stack>
	);
}

type DecisionProps = {
	listed: (typeof CASES)[number];
	choice: string | null;
	onChoose: (choice: string) => void;
};

function Decision({ listed, choice, onChoose }: DecisionProps) {
	const question = useId();

	return (
		<Stack gap={2}>
			<Text as="h3" id={question}>
				<strong>{listed.text}</strong>
			</Text>
			<ChoiceGroup aria-labelledby={question} onValueChange={onChoose} value={choice}>
				{listed.choices.map((text) => (
					<ChoiceButton key={text} value={text}>
						{text}
					</ChoiceButton>
				))}
			</ChoiceGroup>
			{/* Room for the longest answer, so that the next case never moves under the pointer. */}
			<div className="min-h-24" role="status">
				{choice && (
					<Text>
						<strong>{verdictOn(listed, choice)}</strong> {listed.why}
					</Text>
				)}
			</div>
		</Stack>
	);
}
