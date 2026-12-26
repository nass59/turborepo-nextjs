import type { Meta, StoryObj } from "@storybook/react-vite";
import { useSlowTime, WithBottomBar } from "@workspace/design-system/components/bottom-bar";
import { Card } from "@workspace/design-system/components/card";
import { Find } from "@workspace/design-system/components/find";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { useState } from "react";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import { inEveryLook } from "./looks";

const QUESTIONS = [
	{
		path: "/instant",
		title: "Why does the like button feel instant?",
		topic: "useOptimistic",
		keywords: ["react"],
	},
	{
		path: "/build",
		title: "Why was the second build so fast?",
		topic: "Remote caching",
		keywords: ["turborepo"],
	},
];

function Heart() {
	return (
		<Card runs="In your browser">
			<Stack gap={2}>
				<Text size="heading">The heart</Text>
				<Text>The server waits {400 * useSlowTime()} ms.</Text>
				{/* Stands for an animation that explains something. */}
				<div
					className="h-2 w-24 rounded-full bg-quiet transition duration-explain"
					data-testid="explains"
				/>
			</Stack>
		</Card>
	);
}

function HandsOnPage() {
	const [dark, setDark] = useState(false);
	const [opened, setOpened] = useState("");

	const find = (
		<Find
			dark={dark}
			matches={({ label = "", keywords = [] }, query) =>
				[label, ...keywords].join(" ").toLowerCase().includes(query.toLowerCase())
			}
			onDarkChange={setDark}
			onOpen={setOpened}
			questions={QUESTIONS}
		/>
	);

	return (
		<WithBottomBar find={find}>
			<Stack gap={6}>
				<Text role="status" size="small">
					{opened && `Opened ${opened}`}
				</Text>
				<Heart />
			</Stack>
		</WithBottomBar>
	);
}

const meta = {
	title: "hands-on/BottomBar",
	component: HandsOnPage,
	tags: ["autodocs"],
	parameters: {
		layout: "fullscreen",
		// The three looks draw the bar three times on one page; the site has one.
		a11y: { config: { rules: [{ id: "landmark-unique", enabled: false }] } },
	},
	decorators: [inEveryLook],
} satisfies Meta<typeof HandsOnPage>;

export default meta;

type Story = StoryObj<typeof meta>;
type Canvas = ReturnType<typeof within>;

const inLight = (canvas: Canvas) => within(canvas.getByRole("group", { name: "Light" }));

export const Default: Story = {};

export const SlowTime: Story = {
	play: async ({ canvas }) => {
		const light = inLight(canvas);
		const slowTime = within(light.getByRole("radiogroup", { name: "Slow time" }));
		const explains = light.getByTestId("explains");

		await expect(slowTime.getByRole("radio", { name: "Real speed" })).toBeChecked();
		await expect(getComputedStyle(explains).transitionDuration).toBe("0.7s");

		await userEvent.click(slowTime.getByRole("radio", { name: "5 times slower" }));
		await expect(light.getByText("The server waits 2000 ms.")).toBeVisible();
		await expect(getComputedStyle(explains).transitionDuration).toBe("3.5s");

		await userEvent.keyboard("{ArrowRight}");
		await expect(slowTime.getByRole("radio", { name: "20 times slower" })).toBeChecked();
		await expect(light.getByText("The server waits 8000 ms.")).toBeVisible();
	},
};

export const Xray: Story = {
	play: async ({ canvas }) => {
		const light = inLight(canvas);
		const xray = light.getByRole("button", { name: "X-ray" });
		const runs = light.getByText("In your browser");

		await expect(runs).not.toBeVisible();

		await userEvent.click(xray);
		await expect(xray).toHaveAttribute("aria-pressed", "true");
		await expect(runs).toBeVisible();
	},
};

export const FindAQuestion: Story = {
	play: async ({ canvas }) => {
		const light = inLight(canvas);
		const button = light.getByRole("button", { name: "Find" });

		await userEvent.click(button);
		const dialog = within(await screen.findByRole("dialog", { name: "Every question" }));
		await expect(dialog.getAllByRole("option")).toHaveLength(QUESTIONS.length);

		await userEvent.keyboard("turborepo");
		await waitFor(() => expect(dialog.getAllByRole("option")).toHaveLength(1));

		await userEvent.keyboard("{Enter}");
		await expect(await light.findByText("Opened /build")).toBeVisible();
		await waitFor(() => expect(button).toHaveFocus());
	},
};

/** Left open, so that its colours are checked too: Find opens with X-ray on. */
export const FindInXray: Story = {
	play: async ({ canvas }) => {
		const light = inLight(canvas);
		await userEvent.click(light.getByRole("button", { name: "X-ray" }));

		await userEvent.click(light.getByRole("button", { name: "Find" }));
		const dialog = within(await screen.findByRole("dialog", { name: "Every question" }));
		const theme = dialog.getByRole("switch", { name: /Dark theme/ });

		await userEvent.click(theme);
		await expect(theme).toBeChecked();
		await expect(dialog.getByText("X-ray looks the same in both themes.")).toBeVisible();
	},
};
