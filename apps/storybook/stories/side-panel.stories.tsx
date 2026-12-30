import type { Meta, StoryObj } from "@storybook/react-vite";
import { SidePanel } from "@workspace/design-system/components/side-panel";
import { SidePanelButton } from "@workspace/design-system/components/side-panel-button";
import { Text } from "@workspace/design-system/components/text";
import { useState } from "react";
import { expect, screen, userEvent, waitFor } from "storybook/test";

function PanelAndButton() {
	const [isOpen, setIsOpen] = useState(false);

	return (
		<>
			<SidePanelButton onClick={() => setIsOpen(true)}>Behind this page</SidePanelButton>
			<SidePanel onOpenChange={setIsOpen} open={isOpen} title="Behind this page">
				<Text>What the airline needed, and what changed.</Text>
			</SidePanel>
		</>
	);
}

/** One look at a time: the button and the panel take their place from the screen, not from their parent. */
const meta = {
	title: "SidePanel",
	component: PanelAndButton,
	parameters: { layout: "fullscreen" },
	decorators: [
		(Story, { parameters }) => (
			<div className={parameters.isDark ? "dark" : undefined}>
				<div className="min-h-screen bg-page font-sans text-text">
					<Story />
				</div>
			</div>
		),
	],
} satisfies Meta<typeof PanelAndButton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Closed: Story = {};

const openIt: Story["play"] = async () => {
	await userEvent.click(screen.getByRole("button", { name: "Behind this page" }));
	await screen.findByRole("dialog", { name: "Behind this page" });
};

export const Light: Story = { play: openIt };

export const Dark: Story = { parameters: { isDark: true }, play: openIt };

export const ClosedAgain: Story = {
	play: async (context) => {
		await openIt(context);

		await userEvent.click(screen.getByRole("button", { name: "Close" }));

		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
	},
};
