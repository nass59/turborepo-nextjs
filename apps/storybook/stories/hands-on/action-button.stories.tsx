import type { Meta, StoryObj } from "@storybook/react-vite";
import { ActionButton } from "@workspace/design-system/components/action-button";
import { expect, fn, userEvent, within } from "storybook/test";
import { inEveryLook } from "./looks";

const meta = {
	title: "hands-on/ActionButton",
	component: ActionButton,
	tags: ["autodocs"],
	parameters: { layout: "fullscreen" },
	decorators: [inEveryLook],
	args: { children: "Press both hearts", onClick: fn() },
} satisfies Meta<typeof ActionButton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Quiet: Story = { args: { children: "Show the solution", quiet: true } };

export const Disabled: Story = {
	args: { disabled: true },
	play: async ({ args, canvas }) => {
		const light = within(canvas.getByRole("group", { name: "Light" }));
		const button = light.getByRole("button");

		await userEvent.click(button);
		await userEvent.keyboard("{Enter} ");

		// It keeps the keyboard's place, and says why nothing happens.
		await expect(button).toHaveFocus();
		await expect(button).toHaveAttribute("aria-disabled", "true");
		await expect(args.onClick).not.toHaveBeenCalled();
		// ui-sdk's default style fades a disabled button, which makes its text hard to read.
		await expect(getComputedStyle(button).opacity).toBe("1");
	},
};

export const LongLabel: Story = {
	args: { children: "Choose a random number as the key of each row, and try it on the list above" },
	decorators: [
		(Story) => (
			<div className="w-48">
				<Story />
			</div>
		),
	],
	play: async ({ canvas }) => {
		const light = within(canvas.getByRole("group", { name: "Light" }));
		const button = light.getByRole("button");

		// ui-sdk's default style gives a button one line, which a phone has no room for.
		await expect(button.offsetWidth).toBeLessThanOrEqual(192);
		await expect(button.scrollHeight).toBeLessThanOrEqual(button.offsetHeight);
	},
};

export const WithTheKeyboard: Story = {
	play: async ({ args, canvas }) => {
		const light = within(canvas.getByRole("group", { name: "Light" }));
		const button = light.getByRole("button");

		await userEvent.tab();
		await expect(button).toHaveFocus();
		await expect(getComputedStyle(button).outlineStyle).toBe("solid");

		await userEvent.keyboard("{Enter}");
		await userEvent.keyboard(" ");
		await expect(args.onClick).toHaveBeenCalledTimes(2);
	},
};
