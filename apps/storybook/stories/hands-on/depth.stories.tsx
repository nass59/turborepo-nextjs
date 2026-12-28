import type { Meta, StoryObj } from "@storybook/react-vite";
import { Depth, DepthPart } from "@workspace/design-system/components/depth";
import { JumpLink } from "@workspace/design-system/components/jump-link";
import { Text } from "@workspace/design-system/components/text";
import { expect, userEvent, within } from "storybook/test";
import { inEveryLook } from "./looks";

const meta = {
	title: "hands-on/Depth",
	component: Depth,
	subcomponents: { DepthPart },
	tags: ["autodocs"],
	parameters: {
		layout: "fullscreen",
		// Only here: `inEveryLook` draws the part three times, so its id comes three times.
		a11y: { config: { rules: [{ id: "duplicate-id", enabled: false }] } },
	},
	decorators: [inEveryLook],
	// The address stays as it is: when it changes, Vitest loses the page. The Experiments' `visits` follow the real link.
	beforeEach() {
		const stay = (event: MouseEvent) => event.preventDefault();
		document.addEventListener("click", stay);

		return () => document.removeEventListener("click", stay);
	},
	args: {
		plainWords: (
			<DepthPart title="The idea">
				<Text>One heart shows the result you expect.</Text>
			</DepthPart>
		),
		usingItWell: <Text>Show a guess when going back harms nobody.</Text>,
		underTheHood: (
			<DepthPart title="Why the second request waits">
				<Text>Next.js sends Server Actions one at a time.</Text>
			</DepthPart>
		),
	},
} satisfies Meta<typeof Depth>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Pressed again after another Depth was opened, the link still works, although the address doesn't change. */
export const FromALink: Story = {
	render: (args) => (
		<>
			<JumpLink to="under-the-hood">Under the hood</JumpLink>
			<Depth {...args} />
		</>
	),
	play: async ({ canvas }) => {
		const light = within(canvas.getByRole("group", { name: "Light" }));
		const link = light.getByRole("link", { name: "Under the hood" });
		const hood = light.getByRole("tab", { name: "Under the hood" });

		await userEvent.click(link);
		await expect(hood).toHaveAttribute("aria-selected", "true");

		await userEvent.click(light.getByRole("tab", { name: "In plain words" }));
		await expect(hood).toHaveAttribute("aria-selected", "false");

		await userEvent.click(link);
		await expect(hood).toHaveAttribute("aria-selected", "true");
		await expect(light.getByText(/one at a time/)).toBeVisible();
	},
};
