import type { Meta, StoryObj } from "@storybook/react-vite";
import { ChoiceButton, ChoiceGroup } from "@workspace/design-system/components/choice-button";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import { inEveryLook } from "./looks";

const QUESTION = "What does the heart do when the server refuses?";

function Question({ initial }: { initial: string | null }) {
	const [answer, setAnswer] = useState(initial);

	return (
		<ChoiceGroup aria-label={QUESTION} onValueChange={setAnswer} value={answer}>
			<ChoiceButton value="stays">It stays red</ChoiceButton>
			<ChoiceButton value="back">It goes back to grey</ChoiceButton>
			<ChoiceButton value="error">
				It stays red until the visitor leaves the page and comes back
			</ChoiceButton>
		</ChoiceGroup>
	);
}

const meta = {
	title: "hands-on/ChoiceButton",
	component: Question,
	tags: ["autodocs"],
	parameters: { layout: "fullscreen" },
	decorators: [inEveryLook],
	args: { initial: null },
} satisfies Meta<typeof Question>;

export default meta;

type Story = StoryObj<typeof meta>;

export const NothingChosen: Story = {};

export const Chosen: Story = { args: { initial: "back" } };

export const LongAnswer: Story = {
	play: async ({ canvas }) => {
		const light = within(canvas.getByRole("group", { name: "Light" }));
		const long = light.getByRole("radio", { name: /until the visitor leaves/ });
		const text = light.getByText(/until the visitor leaves/);

		// ui-sdk's default style gives a button one line's height.
		await expect(text.getBoundingClientRect().height).toBeGreaterThan(30);
		await expect(long.clientHeight).toBeGreaterThanOrEqual(text.offsetHeight + 16);
	},
};

export const WithTheMouse: Story = {
	play: async ({ canvas }) => {
		const light = within(canvas.getByRole("group", { name: "Light" }));
		const answer = light.getByRole("radio", { name: "It goes back to grey" });

		// ui-sdk's default style makes a button wait 0.3 s before it reacts.
		await expect(getComputedStyle(answer).transitionDelay).toBe("0s");

		await userEvent.click(answer);
		await expect(answer).toBeChecked();
		await expect(light.getByRole("radio", { name: "It stays red" })).not.toBeChecked();
	},
};

export const WithTheKeyboard: Story = {
	play: async ({ canvas }) => {
		const light = within(canvas.getByRole("group", { name: "Light" }));
		const question = light.getByRole("radiogroup", { name: QUESTION });
		const first = light.getByRole("radio", { name: "It stays red" });
		const second = light.getByRole("radio", { name: "It goes back to grey" });
		const third = light.getByRole("radio", { name: /until the visitor leaves/ });

		await userEvent.tab();
		await expect(first).toHaveFocus();
		await expect(first).not.toBeChecked();
		await expect(getComputedStyle(first).outlineStyle).toBe("solid");
		// At once, not faded in: --focus in light.
		await expect(getComputedStyle(first).outlineColor).toBe("rgb(0, 113, 107)");
		await expect(getComputedStyle(second).outlineStyle).toBe("none");

		await userEvent.keyboard(" ");
		await expect(first).toBeChecked();

		await userEvent.keyboard("{ArrowDown}");
		await expect(second).toHaveFocus();
		await expect(second).toBeChecked();

		await userEvent.keyboard("{ArrowUp}{ArrowUp}");
		await expect(third).toBeChecked();

		// One Tab leaves the question: its answers are one stop.
		await userEvent.tab();
		await expect(question.contains(document.activeElement)).toBe(false);
	},
};
