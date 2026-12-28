import type { Meta, StoryObj } from "@storybook/react-vite";
import { ActionButton } from "@workspace/design-system/components/action-button";
import { EventList } from "@workspace/design-system/components/event-list";
import { useState } from "react";
import { expect, fireEvent, within } from "storybook/test";
import { inEveryLook } from "./looks";

/** The line behind each type of event. The guess has none. */
const LINES: Record<string, string> = {
	pressed: "onStart(liked);",
	confirmed: '({ ok }) => (ok ? "confirmed" : "refused"),',
};

const meta = {
	title: "hands-on/EventList",
	component: EventList,
	tags: ["autodocs"],
	parameters: { layout: "fullscreen" },
	decorators: [inEveryLook],
	args: {
		events: [
			{ type: "pressed", t: 0, data: { side: "guesses" } },
			{ type: "guess-shown", t: 4.2, data: { side: "guesses" } },
			{ type: "confirmed", t: 412.7, data: { sides: ["guesses"], note: "a".repeat(80) } },
		],
		vocabulary: {
			pressed: "You pressed the heart",
			"guess-shown": "The heart showed the guess",
			confirmed: "The server said yes",
		},
		time: ({ t }) => `${Math.round(t)} ms`,
		recorded: false,
		children: <p>Times count from the press.</p>,
	},
} satisfies Meta<typeof EventList>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
	play: async ({ canvas }) => {
		for (const name of ["Light", "Dark"]) {
			const look = within(canvas.getByRole("group", { name }));

			await expect(look.queryByRole("list")).toBeNull();
			await expect(look.queryByRole("heading")).toBeNull();
		}

		const xray = within(canvas.getByRole("group", { name: "X-ray" }));
		const [, shown] = xray.getAllByRole("listitem");

		await expect(
			xray.getByRole("heading", { name: "The events of your last press" }),
		).toBeVisible();
		await expect(xray.getByText("Times count from the press.")).toBeVisible();
		await expect(shown).toHaveTextContent(
			'4 msguess-shown {"side":"guesses"}The heart showed the guess',
		);

		const list = xray.getByRole("list");
		await expect(list).toBeVisible();
		await expect(list.scrollWidth).toBe(list.clientWidth);
	},
};

export const Recorded: Story = {
	args: { recorded: true },
	play: async ({ canvas }) => {
		const xray = within(canvas.getByRole("group", { name: "X-ray" }));

		await expect(
			xray.getByRole("heading", { name: "The events of a recorded press" }),
		).toBeVisible();
	},
};

export const WithCode: Story = {
	args: { codeOf: ({ type }) => LINES[type] },
	play: async ({ canvas, userEvent }) => {
		const xray = within(canvas.getByRole("group", { name: "X-ray" }));
		const pressed = xray.getByRole("button", { name: /You pressed the heart/ });
		const confirmed = xray.getByRole("button", { name: /The server said yes/ });

		await expect(xray.getAllByRole("button")).toHaveLength(2);
		await expect(pressed).toHaveAttribute("aria-expanded", "false");

		await userEvent.tab();
		await expect(pressed).toHaveFocus();
		await userEvent.keyboard("{Enter}");
		await expect(pressed).toHaveAttribute("aria-expanded", "true");
		await expect(xray.getByText("onStart(liked);")).toBeVisible();

		await userEvent.tab();
		await expect(confirmed).toHaveFocus();
		await userEvent.keyboard(" ");
		await expect(confirmed).toHaveAttribute("aria-expanded", "true");
		await expect(pressed).toHaveAttribute("aria-expanded", "false");
		await expect(xray.queryByText("onStart(liked);")).toBeNull();
		await expect(xray.getByText(/=> \(ok \?/)).toBeVisible();

		const list = xray.getByRole("list");
		await expect(list.scrollWidth).toBe(list.clientWidth);

		await userEvent.keyboard("{Enter}");
		await expect(confirmed).toHaveAttribute("aria-expanded", "false");
		await expect(xray.queryByText(/=> \(ok \?/)).toBeNull();
	},
};

/** An event can arrive late, above the one being read. */
export const LateEvent: Story = {
	args: { codeOf: ({ type }) => LINES[type] },
	render: function WithLateEvent({ events, ...args }) {
		const [late, setLate] = useState(false);

		return (
			<>
				<EventList {...args} events={late ? events : events.filter((e) => e.type !== "pressed")} />
				<ActionButton onClick={() => setLate(true)}>Add an event above</ActionButton>
			</>
		);
	},
	play: async ({ canvas, userEvent }) => {
		const xray = within(canvas.getByRole("group", { name: "X-ray" }));
		const confirmed = xray.getByRole("button", { name: /The server said yes/ });
		await userEvent.click(confirmed);

		// Not `userEvent`, which would move the focus to the button it presses.
		await fireEvent.click(xray.getByRole("button", { name: "Add an event above" }));

		await expect(xray.getAllByRole("listitem")).toHaveLength(3);
		await expect(xray.getByRole("button", { name: /The server said yes/ })).toBe(confirmed);
		await expect(confirmed).toHaveAttribute("aria-expanded", "true");
		await expect(confirmed).toHaveFocus();
		await expect(xray.getByText(/=> \(ok \?/)).toBeVisible();
	},
};
