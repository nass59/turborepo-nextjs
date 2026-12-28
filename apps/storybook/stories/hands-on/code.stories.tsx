import type { Meta, StoryObj } from "@storybook/react-vite";
import { Code } from "@workspace/design-system/components/code";
import { Text } from "@workspace/design-system/components/text";
import { inEveryLook } from "./looks";

const meta = {
	title: "hands-on/Code",
	component: Code,
	tags: ["autodocs"],
	parameters: { layout: "fullscreen" },
	decorators: [inEveryLook],
	args: { children: "useOptimistic" },
} satisfies Meta<typeof Code>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InASentence: Story = {
	render: (args) => (
		<Text>
			<Code {...args} /> is the part of React that holds the guess.
		</Text>
	),
};
