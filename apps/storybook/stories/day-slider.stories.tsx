import type { Meta, StoryObj } from "@storybook/react-vite";
import { DaySlider } from "@workspace/design-system/components/day-slider";
import { expect, fn, userEvent, within } from "storybook/test";
import { inEveryLook } from "./looks";

const meta = {
	title: "DaySlider",
	component: DaySlider,
	tags: ["autodocs"],
	parameters: { layout: "fullscreen" },
	decorators: [inEveryLook],
	args: {
		label: "Time of day",
		names: ["Morning", "Day", "Sunset", "Night"],
		value: 1,
		onValueChange: fn(),
	},
} satisfies Meta<typeof DaySlider>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Day: Story = {
	play: async ({ args, canvas }) => {
		const light = within(canvas.getByRole("group", { name: "Light" }));

		const slider = light.getByRole("slider", { name: "Time of day" });

		await expect(slider).toHaveAttribute("aria-valuetext", "Day");
		await userEvent.tab();
		await expect(slider).toHaveFocus();
		await userEvent.keyboard("{ArrowRight}");

		await expect(args.onValueChange).toHaveBeenCalledWith(1.05);
	},
};

export const Night: Story = { args: { value: 3 } };
