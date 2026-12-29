import type { Meta, StoryObj } from "@storybook/react-vite";
import { WindowSwitch } from "@workspace/design-system/components/window-switch";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { inEveryLook } from "./looks";

const meta = {
	title: "WindowSwitch",
	component: WindowSwitch,
	tags: ["autodocs"],
	parameters: { layout: "fullscreen" },
	decorators: [inEveryLook],
	args: { label: "Night", checked: false, onCheckedChange: fn() },
} satisfies Meta<typeof WindowSwitch>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Day: Story = {
	play: async ({ args, canvas }) => {
		const light = within(canvas.getByRole("group", { name: "Light" }));

		await userEvent.click(light.getByRole("switch", { name: "Night" }));

		await waitFor(() => expect(args.onCheckedChange).toHaveBeenCalledWith(true));
	},
};

export const Night: Story = {
	args: { checked: true },
	play: async ({ args, canvas }) => {
		const light = within(canvas.getByRole("group", { name: "Light" }));

		await userEvent.tab();
		await expect(light.getByRole("switch", { name: "Night" })).toHaveFocus();
		await userEvent.keyboard(" ");

		await waitFor(() => expect(args.onCheckedChange).toHaveBeenCalledWith(false));
	},
};

export const ChangedMind: Story = {
	play: async ({ args, canvas }) => {
		const light = within(canvas.getByRole("group", { name: "Light" }));

		await userEvent.dblClick(light.getByRole("switch", { name: "Night" }));

		// Longer than the shade takes to come down.
		await new Promise((resolve) => setTimeout(resolve, 500));
		await expect(args.onCheckedChange).not.toHaveBeenCalled();
	},
};
