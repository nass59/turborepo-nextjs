import type { Meta, StoryObj } from "@storybook/react-vite";
import { ActionButton } from "@workspace/design-system/components/action-button";
import { Prediction, usePrediction } from "@workspace/design-system/components/prediction";
import { Verdict } from "@workspace/design-system/components/question";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import { inEveryLook } from "./looks";

const GUESSES = [
	{ id: "stays", text: "It changes, and stays changed" },
	{ id: "back", text: "It changes, then goes back" },
] as const;

type Guess = (typeof GUESSES)[number]["id"];

const TITLE = "What if the server refuses?";
const QUESTION = "You press the heart, and the server says no. What does it do?";

/** The button stands for the Demo: the answer happens as soon as it is pressed. */
function Example() {
	const [refusals, setRefusals] = useState(0);
	const prediction = usePrediction<Guess>("back", refusals);

	function watch() {
		prediction.ask();
		setRefusals(refusals + 1);
	}

	return (
		<Prediction
			action={
				<ActionButton onClick={watch}>
					{prediction.guess ? "Watch" : "Skip, and watch"}
				</ActionButton>
			}
			guesses={GUESSES}
			prediction={prediction}
			question={QUESTION}
			title={TITLE}
		>
			{prediction.isAnswered && (
				<Verdict verdict={prediction.verdict}>The heart changed, then went back.</Verdict>
			)}
		</Prediction>
	);
}

const meta = {
	title: "hands-on/Prediction",
	component: Prediction,
	tags: ["autodocs"],
	parameters: { layout: "fullscreen" },
	decorators: [inEveryLook],
	args: {
		title: TITLE,
		question: QUESTION,
		guesses: GUESSES,
		prediction: { guess: null, choose() {} },
		action: null,
		children: null,
	},
	render: () => <Example />,
} satisfies Meta<typeof Prediction>;

export default meta;

type Story = StoryObj<typeof meta>;

export const NoAnswer: Story = {};

export const Right: Story = {
	play: async ({ canvas }) => {
		const light = within(canvas.getByRole("group", { name: "Light" }));

		await userEvent.click(light.getByRole("radio", { name: "It changes, then goes back" }));
		await expect(light.getByRole("status")).toBeEmptyDOMElement();

		await userEvent.click(light.getByRole("button", { name: "Watch" }));
		await expect(light.getByRole("status")).toHaveTextContent("You guessed right. The heart");
	},
};

export const Wrong: Story = {
	play: async ({ canvas }) => {
		const light = within(canvas.getByRole("group", { name: "Light" }));

		await userEvent.click(light.getByRole("radio", { name: "It changes, and stays changed" }));
		await userEvent.click(light.getByRole("button", { name: "Watch" }));

		await expect(light.getByRole("status")).toHaveTextContent("Not quite. The heart");
	},
};

export const Skipped: Story = {
	play: async ({ canvas }) => {
		const light = within(canvas.getByRole("group", { name: "Light" }));

		await userEvent.click(light.getByRole("button", { name: "Skip, and watch" }));

		await expect(light.getByRole("status")).toHaveTextContent(/^The heart changed/);
	},
};
