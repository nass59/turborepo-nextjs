import type { Meta, StoryObj } from "@storybook/react-vite";
import { WithBottomBar } from "@workspace/design-system/components/bottom-bar";
import { Code } from "@workspace/design-system/components/code";
import { CompareFiles } from "@workspace/design-system/components/compare-files";
import { HandsOnPage } from "@workspace/design-system/components/hands-on-page";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { expect, userEvent, within } from "storybook/test";
import byUpdate from "./by-update.ts?raw";
import byValue from "./by-value.ts?raw";
import { CounterLab, NAMES } from "./counter-lab";
import { Repair } from "./repair";

/** A small Experiment, whole: what to start from for a new one. In an Experiment, this is `page.tsx`. */
function ExamplePage() {
	return (
		<HandsOnPage
			experiment={{
				topic: "React state",
				title: "Why did my counter miss one?",
				intro: "Both buttons add 1, twice. Press them and compare.",
			}}
			goal="You will learn which count a press starts from."
			minutes={2}
			testedOn="React 19.2"
		>
			<CounterLab>
				<CompareFiles
					code={{ before: byValue, after: byUpdate }}
					files={{ before: "by-value.ts", after: "by-update.ts" }}
					names={NAMES}
					runs="In your browser"
					title="The code of both buttons"
				>
					<Text>
						Given a function, <Code>setCount</Code> hands it the latest count.
					</Text>
				</CompareFiles>
			</CounterLab>
			<Stack narrow>
				<Repair />
			</Stack>
		</HandsOnPage>
	);
}

const meta = {
	title: "hands-on/Example page",
	component: ExamplePage,
	parameters: { layout: "fullscreen" },
	// The site puts this bar around every page. X-ray is in it.
	decorators: [
		(Story) => (
			<div className="flex min-h-screen font-sans">
				<WithBottomBar find={null}>
					<Story />
				</WithBottomBar>
			</div>
		),
	],
} satisfies Meta<typeof ExamplePage>;

export default meta;

type Story = StoryObj<typeof meta>;

export const FirstSight: Story = {
	play: async ({ canvas, canvasElement }) => {
		const skipTo = within(canvas.getByRole("navigation", { name: "Skip to a part of this page" }));

		for (const link of skipTo.getAllByRole("link")) {
			await expect(canvasElement.querySelector(link.getAttribute("href") ?? "")).toBeVisible();
		}
	},
};

export const FromThePressToTheRepair: Story = {
	play: async ({ canvas }) => {
		const press = (name: string) => userEvent.click(canvas.getByRole("button", { name }));
		const count = (name: string) => canvas.getByRole("status", { name: `Count of “${name}”` });

		await press("Add to the latest count");
		await expect(count("Add to the latest count")).toHaveTextContent("2");
		await press("Add to the count");
		await expect(count("Add to the count")).toHaveTextContent("1");
		await expect(canvas.getByText(/^Your last press: the count went from 0 to 1/)).toBeVisible();

		await userEvent.click(canvas.getByRole("radio", { name: "It goes up by 1" }));
		await press("Add three times");
		await expect(canvas.getByText(/^You guessed right/, { selector: "strong" })).toBeVisible();

		await userEvent.click(canvas.getByRole("radio", { name: "Add to the latest count" }));
		await press("Add two");
		await expect(canvas.getByText("The site records it as Finished.")).toBeVisible();
	},
};
