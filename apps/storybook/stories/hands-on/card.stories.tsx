import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "@workspace/design-system/components/card";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { expect, within } from "storybook/test";
import { inEveryLook } from "./looks";

const meta = {
	title: "hands-on/Card",
	component: Card,
	tags: ["autodocs"],
	parameters: { layout: "fullscreen" },
	decorators: [inEveryLook],
} satisfies Meta<typeof Card>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
	args: {
		children: (
			<Stack gap={2}>
				<Text size="heading">Waits for the server</Text>
				<Text tone="quiet">The heart turns red when the answer arrives.</Text>
			</Stack>
		),
	},
};

export const SaysWhereItRuns: Story = {
	args: { ...Default.args, runs: "In your browser" },
	play: async ({ canvas }) => {
		const label = (look: string) =>
			within(canvas.getByRole("group", { name: look })).getByText("In your browser");

		await expect(label("X-ray")).toBeVisible();
		await expect(label("Light")).not.toBeVisible();
		await expect(label("Dark")).not.toBeVisible();
	},
};
