import type { Meta, StoryObj } from "@storybook/react-vite";
import { Code } from "@workspace/design-system/components/code";
import { CompareFiles } from "@workspace/design-system/components/compare-files";
import { Text } from "@workspace/design-system/components/text";
import { expect, within } from "storybook/test";
import { inEveryLook } from "./looks";

const meta = {
	title: "hands-on/CompareFiles",
	component: CompareFiles,
	tags: ["autodocs"],
	parameters: {
		layout: "fullscreen",
		// Only here: `inEveryLook` draws the part three times, so each file's name comes three times.
		a11y: { config: { rules: [{ id: "landmark-unique", enabled: false }] } },
	},
	decorators: [inEveryLook],
	args: {
		id: "code",
		title: "The code of both hearts",
		children: (
			<Text>
				Each file asks the server with <Code>save</Code>. The lines with a + are new or changed.
			</Text>
		),
		names: { before: "Waits for the server", after: "Shows a guess first" },
		files: { before: "try-it/waits.tsx", after: "try-it/guesses.tsx" },
		code: {
			before: "async function press() {\n\tawait save();\n}\n",
			after: "async function press() {\n\tshowGuess(!liked);\n\tawait save();\n}\n",
		},
		runs: "In your browser",
	},
} satisfies Meta<typeof CompareFiles>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
	play: async ({ canvas }) => {
		const light = within(canvas.getByRole("group", { name: "Light" }));
		const before = light.getByRole("region", { name: "Code: Waits for the server" });
		const after = light.getByRole("region", { name: "Code: Shows a guess first" });

		await expect(within(before).getByText("waits.tsx")).toBeVisible();
		// Only the second file has new lines.
		await expect(within(before).queryByRole("insertion")).toBeNull();
		await expect(within(after).getByRole("insertion")).toHaveTextContent("+ showGuess(!liked);");
	},
};
