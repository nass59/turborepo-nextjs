"use client";

import { ChoiceButton, ChoiceGroup } from "@workspace/design-system/components/choice-button";
import { Code } from "@workspace/design-system/components/code";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { useId, useState } from "react";
import { allDecided, CASES, CHOICES, type Choice, type Decisions, verdictOn } from "./cases";

/** CONTEXT.md: Depth. Four real cases, where the visitor decides whether to show a guess. */
export function UsingItWell() {
	const [decisions, setDecisions] = useState<Decisions>({});

	return (
		<Stack gap={6}>
			<Text>Four pages ask a server. While it decides, what should each one do?</Text>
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
						<strong>To sum up:</strong> show a guess when the server nearly always agrees and going
						back harms nobody. Otherwise, show that the page is waiting: React’s{" "}
						<Code>useActionState</Code> tells you while it is.
					</Text>
				)}
			</div>
		</Stack>
	);
}

type DecisionProps = {
	listed: (typeof CASES)[number];
	choice: Choice | null;
	onChoose: (choice: Choice) => void;
};

function Decision({ listed, choice, onChoose }: DecisionProps) {
	const question = useId();

	return (
		<Stack gap={2}>
			<Text as="h3" id={question}>
				<strong>{listed.text}</strong>
			</Text>
			<ChoiceGroup
				aria-labelledby={question}
				// as: the choices below only hold these values.
				onValueChange={(value) => onChoose(value as Choice)}
				value={choice}
			>
				{CHOICES.map(({ value, text }) => (
					<ChoiceButton key={value} value={value}>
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
