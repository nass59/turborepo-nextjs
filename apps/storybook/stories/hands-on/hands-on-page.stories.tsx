import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "@workspace/design-system/components/card";
import { HandsOnPage } from "@workspace/design-system/components/hands-on-page";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { expect, within } from "storybook/test";
import { inEveryLook } from "./looks";

const meta = {
	title: "hands-on/HandsOnPage",
	component: HandsOnPage,
	tags: ["autodocs"],
	parameters: {
		layout: "fullscreen",
		// Only here: `inEveryLook` draws the page three times, so its links are named three times.
		a11y: { config: { rules: [{ id: "landmark-unique", enabled: false }] } },
	},
	decorators: [inEveryLook],
	args: {
		experiment: {
			topic: "useOptimistic",
			title: "Why do some like buttons feel instant?",
			intro: "The server needs the same time for both hearts. Press them and compare.",
		},
		goal: "You will learn how a page can answer a press before the server does.",
		minutes: 4,
		testedOn: "Next.js 16.5.3",
		children: (
			<Stack narrow>
				<Card>
					<Text>Every part of the page</Text>
				</Card>
			</Stack>
		),
	},
} satisfies Meta<typeof HandsOnPage>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
	play: async ({ canvas }) => {
		const light = within(canvas.getByRole("group", { name: "Light" }));
		const skipTo = within(light.getByRole("navigation", { name: "Skip to a part of this page" }));

		await expect(light.getByRole("heading", { level: 1 })).toBeVisible();
		await expect(light.getByText("About 4 minutes. Tested on Next.js 16.5.3.")).toBeVisible();
		await expect(skipTo.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
			"#code",
			"#under-the-hood",
			"#challenge",
		]);
	},
};
