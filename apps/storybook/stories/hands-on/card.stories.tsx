import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "@workspace/design-system/components/card";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { inEveryLook } from "./looks";

const meta = {
	title: "hands-on/Card",
	component: Card,
	tags: ["autodocs"],
	parameters: { layout: "fullscreen" },
	decorators: [inEveryLook],
} satisfies Meta<typeof Card>;

export default meta;

export const Default: StoryObj<typeof meta> = {
	args: {
		children: (
			<Stack gap={2}>
				<Text size="heading">Waits for the server</Text>
				<Text tone="quiet">The heart turns red when the answer arrives.</Text>
			</Stack>
		),
	},
};
