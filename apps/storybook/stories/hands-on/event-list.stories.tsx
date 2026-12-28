import type { Meta, StoryObj } from "@storybook/react-vite";
import { EventList } from "@workspace/design-system/components/event-list";
import { expect, within } from "storybook/test";
import { inEveryLook } from "./looks";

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
