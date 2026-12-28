import type { Meta, StoryObj } from "@storybook/react-vite";
import { UsingItWell } from "@workspace/design-system/components/using-it-well";
import { expect, userEvent, within } from "storybook/test";
import { inEveryLook } from "./looks";

const choices = { first: "Show a guess", second: "Wait for the server" };

const meta = {
	title: "hands-on/UsingItWell",
	component: UsingItWell,
	tags: ["autodocs"],
	parameters: { layout: "fullscreen" },
	decorators: [inEveryLook],
	args: {
		question: "Two pages ask a server. While it decides, what should each one do?",
		cases: [
			{
				text: "A visitor likes a post",
				choices,
				best: "first",
				otherwise: "It works, but it feels slower.",
				why: "The server nearly always says yes.",
			},
			{
				text: "A customer pays for an order",
				choices,
				best: "second",
				otherwise: "Risky.",
				why: "Someone who reads “Paid” may leave too soon.",
			},
		],
		children: "show a guess when going back harms nobody.",
	},
} satisfies Meta<typeof UsingItWell>;

export default meta;

type Story = StoryObj<typeof meta>;

export const NoAnswer: Story = {};

export const RightThenWrong: Story = {
	play: async ({ canvas }) => {
		const light = within(canvas.getByRole("group", { name: "Light" }));
		const choose = (question: string, choice: string) =>
			userEvent.click(
				within(light.getByRole("radiogroup", { name: question })).getByRole("radio", {
					name: choice,
				}),
			);

		await choose("A visitor likes a post", "Show a guess");
		await expect(light.getByText(/The server nearly always/)).toHaveTextContent(/^Good choice\./);
		// The lesson waits for every case.
		await expect(light.queryByText(/going back harms nobody/)).toBeNull();

		await choose("A customer pays for an order", "Show a guess");
		await expect(light.getByText(/Someone who reads/)).toHaveTextContent(/^Risky\./);
		await expect(light.getByText(/going back harms nobody/)).toHaveTextContent(/^To sum up:/);
	},
};
