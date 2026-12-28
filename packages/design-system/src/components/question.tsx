"use client";

import { ChoiceButton, ChoiceGroup } from "@workspace/design-system/components/choice-button";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { type ReactNode, useId } from "react";

export type Choice<Id extends string> = { id: Id; text: string };

type QuestionProps<Id extends string> = {
	/** A heading above the question, when the question has a card of its own. Without it, the question is the heading. */
	title?: string;
	question: string;
	choices: readonly Choice<Id>[];
	/** The choice the visitor made, or `null` before they choose. */
	chosen: NoInfer<Id> | null;
	onChoose: (id: Id) => void;
};

/** A question and its choices. The `Stack` around it sets the space between them, and holds the {@link Reply}. */
export function Question<Id extends string>(props: QuestionProps<Id>) {
	const { title, question, choices, chosen, onChoose } = props;
	const asked = useId();

	return (
		<>
			{title ? (
				<Stack gap={2}>
					<Text size="heading">{title}</Text>
					<Text id={asked}>{question}</Text>
				</Stack>
			) : (
				<Text as="h3" id={asked}>
					<strong>{question}</strong>
				</Text>
			)}
			<ChoiceGroup
				aria-labelledby={asked}
				// as: the choices below only hold these ids.
				onValueChange={(id) => onChoose(id as Id)}
				value={chosen}
			>
				{choices.map(({ id, text }) => (
					<ChoiceButton key={id} value={id}>
						{text}
					</ChoiceButton>
				))}
			</ChoiceGroup>
		</>
	);
}

/** The space kept for the longest reply, so that nothing below moves when it comes. */
const ROOMS = {
	none: undefined,
	short: "min-h-24",
	long: "min-h-40 lg:min-h-32",
};

type ReplyProps = {
	room?: keyof typeof ROOMS;
	/** Nothing, until there is something to say. */
	children: ReactNode;
};

/** What the page answers. Always render it: a screen reader only hears words that appear in a region it already knows. */
export function Reply({ room = "none", children }: ReplyProps) {
	return (
		<div className={ROOMS[room]} role="status">
			{children}
		</div>
	);
}

/** The first words judge the choice, the rest says why. Without `verdict`, there was nothing to judge. */
export function Verdict({ verdict, children }: { verdict?: string; children: ReactNode }) {
	return (
		<Text>
			{verdict && <strong>{verdict} </strong>}
			{children}
		</Text>
	);
}
