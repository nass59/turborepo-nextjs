import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "@workspace/design-system/components/card";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { inEveryLook } from "./looks";

const meta = {
	title: "Card",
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
				<Text size="heading">Small planes, short hops</Text>
				<Text tone="quiet">Every flight stays inside the Tamarinds.</Text>
			</Stack>
		),
	},
};
