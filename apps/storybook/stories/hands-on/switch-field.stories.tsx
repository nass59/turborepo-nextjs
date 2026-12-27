import type { Meta, StoryObj } from "@storybook/react-vite";
import { SwitchField } from "@workspace/design-system/components/switch-field";
import { type ComponentProps, useState } from "react";
import { expect, within } from "storybook/test";
import { inEveryLook } from "./looks";

const meta = {
	title: "hands-on/SwitchField",
	component: SwitchField,
	tags: ["autodocs"],
	parameters: { layout: "fullscreen" },
	decorators: [inEveryLook],
	render: (args) => <Working {...args} />,
} satisfies Meta<typeof SwitchField>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Keeps its own state, as a page would. */
function Working({ checked: initial, ...args }: ComponentProps<typeof SwitchField>) {
	const [checked, setChecked] = useState(initial);

	return <SwitchField {...args} checked={checked} onCheckedChange={setChecked} />;
}

export const Off: Story = {
	args: { checked: false, onCheckedChange: () => {}, children: "The server refuses" },
	play: async ({ canvas, userEvent }) => {
		const light = within(canvas.getByRole("group", { name: "Light" }));

		await userEvent.click(light.getByText("The server refuses"));
		await expect(light.getByRole("switch", { name: "The server refuses" })).toBeChecked();
		await userEvent.keyboard(" ");
		await expect(light.getByRole("switch")).not.toBeChecked();
	},
};

export const On: Story = { args: { ...Off.args, checked: true } };
