import type { Meta, StoryObj } from "@storybook/react-vite";
import { Kbd, KbdGroup } from "@workspace/design-system/components/ui/kbd";

const meta = {
	title: "ui/Kbd",
	component: Kbd,
	tags: ["autodocs"],
	parameters: { layout: "centered" },
	args: { children: "←" },
} satisfies Meta<typeof Kbd>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Group: Story = {
	render: () => (
		<KbdGroup>
			<Kbd>←</Kbd>
			<Kbd>→</Kbd>
		</KbdGroup>
	),
};
