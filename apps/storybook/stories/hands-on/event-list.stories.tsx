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
	},
} satisfies Meta<typeof EventList>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
	play: async ({ canvas }) => {
		const light = within(canvas.getByRole("group", { name: "Light" }));
		const [, shown] = light.getAllByRole("listitem");

		await expect(shown).toHaveTextContent(
			'4 msguess-shown {"side":"guesses"}The heart showed the guess',
		);

		const list = light.getByRole("list");
		await expect(list.scrollWidth).toBe(list.clientWidth);
	},
};
