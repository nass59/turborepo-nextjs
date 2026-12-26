import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "@workspace/design-system/components/card";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { inEveryLook } from "./looks";

const meta = {
	title: "hands-on/Stack",
	component: Stack,
	tags: ["autodocs"],
	parameters: { layout: "fullscreen" },
	decorators: [inEveryLook],
	args: {
		children: ["One", "Two", "Three"].map((name) => (
			<Card key={name}>
				<Text>{name}</Text>
			</Card>
		)),
	},
} satisfies Meta<typeof Stack>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Close: Story = { args: { gap: 1 } };

export const Row: Story = { args: { row: true, gap: 2 } };
