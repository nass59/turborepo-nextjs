import type { Meta, StoryObj } from "@storybook/react-vite";
import { ActionButton } from "@workspace/design-system/components/action-button";
import {
	Challenge,
	type Repair,
	useChallenge,
} from "@workspace/design-system/components/challenge";
import { Text } from "@workspace/design-system/components/text";
import { expect, userEvent, within } from "storybook/test";
import { inEveryLook } from "./looks";

const TEXTS = {
	id: "challenge",
	title: "Can you repair this list?",
	task: "Remove Ada, and Bruno’s note goes to Chloé. Choose another key, and remove Ada again.",
	question: "Which key would you use?",
	broken: {
		code: "rows.map((row, index) => <Row key={index} />);",
		verdict: "The note is beside Chloé now.",
		why: "Which key keeps it beside Bruno?",
	},
	repairs: [
		{
			id: "random",
			text: "A random number",
			code: "rows.map((row) => <Row key={Math.random()} />);",
			verdict: "Not repaired: the note is gone.",
			why: "Every row got a new number.",
		},
		{
			id: "id",
			text: "The row’s id",
			code: "rows.map((row) => <Row key={row.id} />);",
			verdict: "Repaired: the note is still beside Bruno.",
			why: "The id belongs to the row.",
		},
	],
	codeTitle: "What draws the list",
	hint: "What is the key of Bruno’s row before Ada leaves?",
	finished: <Text>Finished.</Text>,
	runs: "In your browser",
} as const satisfies { repairs: readonly Repair[]; [text: string]: unknown };

type RepairId = (typeof TEXTS.repairs)[number]["id"];

/** The button stands for the broken thing. */
function Example() {
	const challenge = useChallenge<RepairId>("id");
	const { tested, setTested } = challenge;

	return (
		<Challenge
			{...TEXTS}
			challenge={challenge}
			note={!tested && <Text tone="quiet">Remove Ada to test the key.</Text>}
		>
			<ActionButton disabled={tested} onClick={() => setTested(true)}>
				Remove Ada
			</ActionButton>
		</Challenge>
	);
}

const meta = {
	title: "hands-on/Challenge",
	component: Example,
	subcomponents: { Challenge },
	tags: ["autodocs"],
	parameters: {
		layout: "fullscreen",
		// Only here: `inEveryLook` draws the part three times, so its `id` comes three times.
		a11y: { config: { rules: [{ id: "duplicate-id", enabled: false }] } },
	},
	decorators: [inEveryLook],
} satisfies Meta<typeof Example>;

export default meta;

type Story = StoryObj<typeof meta>;

export const NoAnswer: Story = {};

export const Broken: Story = {
	play: async ({ canvas }) => {
		const light = within(canvas.getByRole("group", { name: "Light" }));

		await userEvent.click(light.getByRole("button", { name: "Remove Ada" }));

		await expect(light.getByRole("status")).toHaveTextContent("The note is beside Chloé now.");
		await expect(light.queryByText("Finished.")).toBeNull();
	},
};

export const Wrong: Story = {
	play: async ({ canvas }) => {
		const light = within(canvas.getByRole("group", { name: "Light" }));

		await userEvent.click(light.getByRole("radio", { name: "A random number" }));
		await expect(light.getByRole("heading", { name: /, with your change$/ })).toBeVisible();
		await expect(light.getByRole("insertion")).toHaveTextContent("Math.random()");
		await expect(light.getByRole("status")).not.toHaveTextContent("Not repaired");

		await userEvent.click(light.getByRole("button", { name: "Remove Ada" }));
		await expect(light.getByRole("status")).toHaveTextContent("Not repaired:");
		await expect(light.queryByText("Finished.")).toBeNull();
	},
};

export const Right: Story = {
	play: async ({ canvas }) => {
		const light = within(canvas.getByRole("group", { name: "Light" }));

		await userEvent.click(light.getByRole("radio", { name: "The row’s id" }));
		await expect(light.queryByText("Finished.")).toBeNull();

		await userEvent.click(light.getByRole("button", { name: "Remove Ada" }));
		await expect(light.getByRole("status")).toHaveTextContent("Repaired:");
		await expect(light.getByText("Finished.")).toBeVisible();
	},
};

export const SolutionShown: Story = {
	play: async ({ canvas }) => {
		const light = within(canvas.getByRole("group", { name: "Light" }));

		await userEvent.click(light.getByRole("button", { name: "Show the solution" }));

		await expect(light.getByRole("radio", { name: "The row’s id" })).toBeChecked();
		await expect(light.getByRole("status")).toHaveTextContent("The solution: The id belongs");
		await expect(light.getByText("Finished.")).toBeVisible();
	},
};

export const HintWithTheKeyboard: Story = {
	play: async ({ canvas }) => {
		const light = within(canvas.getByRole("group", { name: "Light" }));
		const button = light.getByRole("button", { name: "Hint" });
		const hint = light.getByText(TEXTS.hint);

		await expect(hint).not.toBeVisible();
		button.focus();
		await userEvent.keyboard("{Enter}");

		await expect(hint).toBeVisible();
		await expect(button).toHaveAttribute("aria-expanded", "true");
		await expect(button).toHaveFocus();
	},
};
