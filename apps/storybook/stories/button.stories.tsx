import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "@workspace/design-system/components/ui/button";

const meta = {
	title: "ui/Button",
	component: Button,
	tags: ["autodocs"],
	parameters: { layout: "centered" },
	args: { children: "Run live" },
} satisfies Meta<typeof Button>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Outline: Story = { args: { variant: "outline", children: "Show Reference Trace" } };

export const Small: Story = { args: { size: "sm" } };

export const Disabled: Story = { args: { disabled: true, children: "Running…" } };
