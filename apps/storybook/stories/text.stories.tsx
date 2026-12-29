import type { Meta, StoryObj } from "@storybook/react-vite";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { inEveryLook } from "./looks";

const meta = {
	title: "Text",
	component: Text,
	tags: ["autodocs"],
	parameters: { layout: "fullscreen" },
	decorators: [inEveryLook],
} satisfies Meta<typeof Text>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Sizes: Story = {
	render: () => (
		<Stack>
			<Text size="title">Small planes between small islands</Text>
			<Text size="lead">Next Airlines flies turboprops across the Tamarinds.</Text>
			<Text size="heading">What can I take on board?</Text>
			<Text>One bag in the cabin and one in the hold.</Text>
			<Text size="small">Weights are per passenger.</Text>
		</Stack>
	),
};

export const Tones: Story = {
	render: () => (
		<Stack gap={2}>
			<Text>Your flight leaves at noon.</Text>
			<Text tone="quiet">A detail that matters less.</Text>
			<Text tone="waiting">Waiting for the airline…</Text>
			<Text tone="confirmed">Your seat is booked.</Text>
			<Text tone="refused">This flight is full.</Text>
		</Stack>
	),
};
