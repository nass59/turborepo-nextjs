import type { Meta, StoryObj } from "@storybook/react-vite";
import { JumpLink } from "@workspace/design-system/components/jump-link";
import { expect, userEvent, within } from "storybook/test";
import { inEveryLook } from "./looks";

const meta = {
	title: "hands-on/JumpLink",
	component: JumpLink,
	tags: ["autodocs"],
	parameters: { layout: "fullscreen" },
	decorators: [inEveryLook],
	args: { to: "code", children: "Code" },
} satisfies Meta<typeof JumpLink>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithTheKeyboard: Story = {
	play: async ({ canvas }) => {
		const light = within(canvas.getByRole("group", { name: "Light" }));
		const link = light.getByRole("link", { name: "Code" });

		await expect(link).toHaveAttribute("href", "#code");

		await userEvent.tab();
		await expect(link).toHaveFocus();
		await expect(getComputedStyle(link).outlineStyle).toBe("solid");
	},
};
