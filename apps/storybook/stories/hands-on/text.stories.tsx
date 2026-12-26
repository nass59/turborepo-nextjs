import type { Meta, StoryObj } from "@storybook/react-vite";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { inEveryLook } from "./looks";

const meta = {
	title: "hands-on/Text",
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
			<Text size="title">Why do some like buttons feel instant?</Text>
			<Text size="lead">Press both hearts. One waits for the server, one shows a guess.</Text>
			<Text size="heading">What happens when the server refuses?</Text>
			<Text>React keeps the guess on screen only while the action is running.</Text>
			<Text size="small">Tested on react@19.3.1</Text>
		</Stack>
	),
};

export const Tones: Story = {
	render: () => (
		<Stack gap={2}>
			<Text>The heart is red.</Text>
			<Text tone="quiet">A detail that matters less.</Text>
			<Text tone="waiting">The server is still checking…</Text>
			<Text tone="confirmed">The server said yes.</Text>
			<Text tone="refused">The server said no.</Text>
		</Stack>
	),
};
