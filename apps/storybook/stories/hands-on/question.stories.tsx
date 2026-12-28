import type { Meta, StoryObj } from "@storybook/react-vite";
import { Question, Reply, Verdict } from "@workspace/design-system/components/question";
import { Stack } from "@workspace/design-system/components/stack";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import { inEveryLook } from "./looks";

const CHOICES = [
	{ id: "guess", text: "Show a guess" },
	{ id: "wait", text: "Wait for the server" },
] as const;

type Id = (typeof CHOICES)[number]["id"];

const WHY = "Someone who reads “Paid” may leave, and never learn that the bank said no.";

type ExampleProps = {
	title?: string;
	/** The choice made before the story starts. */
	initial: Id | null;
};

function Example({ title, initial }: ExampleProps) {
	const [chosen, setChosen] = useState(initial);

	return (
		<Stack gap={title ? 6 : 2}>
			<Question
				choices={CHOICES}
				chosen={chosen}
				onChoose={setChosen}
				question="A customer pays for an order"
				title={title}
			/>
			<Reply room="short">
				{chosen && <Verdict verdict={chosen === "wait" ? "Good choice." : "Risky."}>{WHY}</Verdict>}
			</Reply>
		</Stack>
	);
}

const meta = {
	title: "hands-on/Question",
	component: Question,
	subcomponents: { Reply, Verdict },
	tags: ["autodocs"],
	parameters: { layout: "fullscreen" },
	decorators: [inEveryLook],
	args: { question: "A customer pays for an order", choices: CHOICES, chosen: null, onChoose() {} },
} satisfies Meta<typeof Question>;

export default meta;

type Story = StoryObj<typeof meta>;

export const NoAnswer: Story = { render: () => <Example initial={null} /> };

export const Right: Story = { render: () => <Example initial="wait" /> };

export const Wrong: Story = { render: () => <Example initial="guess" /> };

export const WithATitle: Story = {
	render: () => <Example initial={null} title="What should the page do?" />,
};

export const WithTheKeyboard: Story = {
	render: () => <Example initial={null} />,
	play: async ({ canvas }) => {
		const light = within(canvas.getByRole("group", { name: "Light" }));
		const question = light.getByRole("radiogroup", { name: "A customer pays for an order" });
		// Here before the choice: a screen reader only hears words that appear in a region it already knows.
		const reply = light.getByRole("status");
		const height = question.parentElement?.offsetHeight;

		await expect(reply).toBeEmptyDOMElement();
		await userEvent.tab();
		await userEvent.keyboard(" ");
		await expect(reply).toHaveTextContent(`Risky. ${WHY}`);

		await userEvent.keyboard("{ArrowDown}");
		await expect(light.getByRole("radio", { name: "Wait for the server" })).toHaveFocus();
		await expect(reply).toHaveTextContent(`Good choice. ${WHY}`);
		// Room was kept for the reply, so nothing below it moved.
		await expect(question.parentElement?.offsetHeight).toBe(height);
	},
};
