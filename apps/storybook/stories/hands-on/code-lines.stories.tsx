import type { Meta, StoryObj } from "@storybook/react-vite";
import { CodeLines } from "@workspace/design-system/components/code-lines";
import { expect, within } from "storybook/test";
import { inEveryLook } from "./looks";

const BEFORE = "async function press() {\n\tawait save();\n}\n";
const AFTER = "async function press() {\n\tshowGuess(!liked);\n\tawait save();\n}\n";

const meta = {
	title: "hands-on/CodeLines",
	component: CodeLines,
	tags: ["autodocs"],
	parameters: { layout: "fullscreen" },
	decorators: [inEveryLook],
	args: { code: AFTER },
} satisfies Meta<typeof CodeLines>;

export default meta;

type Story = StoryObj<typeof meta>;

export const NothingChanged: Story = {
	play: async ({ canvas }) => {
		await expect(canvas.queryAllByRole("insertion")).toHaveLength(0);
	},
};

export const Changed: Story = {
	args: { changedFrom: BEFORE },
	play: async ({ canvas }) => {
		const light = within(canvas.getByRole("group", { name: "Light" }));

		await expect(light.getByRole("insertion")).toHaveTextContent("+ showGuess(!liked);");
	},
};

export const LongLine: Story = {
	args: {
		code: 'const answer = await fetch("https://example.com/likes/42?reason=a-long-address-with-no-space-in-it");',
	},
	decorators: [
		(Story) => (
			<div className="w-64">
				<Story />
			</div>
		),
	],
	play: async ({ canvas }) => {
		const light = within(canvas.getByRole("group", { name: "Light" }));
		const box = light.getByRole("code");

		await expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth);
	},
};
