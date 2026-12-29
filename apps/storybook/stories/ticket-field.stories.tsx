import type { Meta, StoryObj } from "@storybook/react-vite";
import { TicketChoice, TicketText } from "@workspace/design-system/components/ticket-field";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { inEveryLook } from "./looks";

const ISLANDS = [
	{ value: "soleya", label: "Soleya" },
	{ value: "montalba", label: "Montalba" },
] as const;

/** Both kinds of box, as a ticket has them. */
function Boxes() {
	const [island, setIsland] = useState<(typeof ISLANDS)[number]["value"]>("soleya");
	const [name, setName] = useState("");

	return (
		<div>
			<TicketChoice label="To" onValueChange={setIsland} options={ISLANDS} value={island} />
			<TicketText
				label="Passenger"
				maxLength={18}
				onValueChange={setName}
				placeholder="Your name"
				value={name}
			/>
		</div>
	);
}

const meta = {
	title: "TicketField",
	component: Boxes,
	parameters: { layout: "fullscreen" },
	decorators: [inEveryLook],
} satisfies Meta<typeof Boxes>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const FilledInWithTheKeyboard: Story = {
	play: async ({ canvas }) => {
		const light = within(canvas.getByRole("group", { name: "Light" }));

		await userEvent.tab();
		await userEvent.keyboard("{Enter}");
		await waitFor(() => expect(light.getByRole("option", { name: "Soleya" })).toHaveFocus());
		await userEvent.keyboard("{ArrowDown}{Enter}");
		await waitFor(() => expect(light.getByRole("combobox", { name: "To" })).toHaveFocus());
		await userEvent.tab();
		await userEvent.keyboard("Ana");

		await expect(light.getByRole("combobox", { name: "To" })).toHaveTextContent("Montalba");
		await expect(light.getByRole("textbox", { name: "Passenger" })).toHaveValue("Ana");
	},
};
