import type { Meta, StoryObj } from "@storybook/react-vite";
import { Tabs } from "@workspace/design-system/components/tabs";
import { Text } from "@workspace/design-system/components/text";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { inEveryLook } from "./looks";

function Example() {
	const [value, setValue] = useState("words");

	return (
		<Tabs
			aria-label="How it is explained"
			onValueChange={setValue}
			tabs={[
				{ value: "words", name: "In plain words", content: <Text>The page shows a guess.</Text> },
				{
					value: "note",
					name: "Your own note",
					content: (
						<label className="flex flex-col gap-2">
							Note
							<input className="rounded-control border-2 border-quiet bg-surface p-2" />
						</label>
					),
				},
				{ value: "hood", name: "Under the hood", content: <Text>The guess expires.</Text> },
			]}
			value={value}
		/>
	);
}

const meta = {
	title: "hands-on/Tabs",
	component: Example,
	tags: ["autodocs"],
	parameters: { layout: "fullscreen" },
	decorators: [inEveryLook],
} satisfies Meta<typeof Example>;

export default meta;

type Story = StoryObj<typeof meta>;

export const First: Story = {};

export const WithTheKeyboard: Story = {
	play: async ({ canvas }) => {
		const light = within(canvas.getByRole("group", { name: "Light" }));
		const tab = (name: string) => light.getByRole("tab", { name });

		await userEvent.tab();
		await expect(tab("In plain words")).toHaveFocus();
		await expect(getComputedStyle(tab("In plain words")).outlineStyle).toBe("solid");

		await userEvent.keyboard("{ArrowRight}");
		await expect(tab("Your own note")).toHaveAttribute("aria-selected", "true");
		// Turned round once the fade ends: --surface on --text in light.
		await waitFor(() =>
			expect(getComputedStyle(tab("Your own note")).color).toBe("rgb(255, 255, 255)"),
		);
		await waitFor(() =>
			expect(getComputedStyle(tab("In plain words")).color).toBe("rgb(24, 24, 17)"),
		);
		await expect(light.getByRole("tabpanel", { name: "Your own note" })).toBeVisible();
		await expect(light.getByText("The page shows a guess.")).not.toBeVisible();
	},
};

export const KeepsWhatWasTyped: Story = {
	play: async ({ canvas }) => {
		const light = within(canvas.getByRole("group", { name: "Light" }));

		await userEvent.click(light.getByRole("tab", { name: "Your own note" }));
		await userEvent.type(light.getByRole("textbox"), "hello");
		await userEvent.click(light.getByRole("tab", { name: "Under the hood" }));
		await userEvent.click(light.getByRole("tab", { name: "Your own note" }));

		await expect(light.getByRole("textbox")).toHaveValue("hello");
	},
};
