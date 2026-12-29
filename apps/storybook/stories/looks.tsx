import type { Decorator } from "@storybook/react-vite";

const LOOKS = [
	{ name: "Light", attributes: {} },
	{ name: "Dark", attributes: { className: "dark" } },
];

/** Draws the story twice, in light and in dark, so neither can be forgotten. */
export const inEveryLook: Decorator = (Story) => (
	<div className="grid font-sans md:grid-cols-2">
		{LOOKS.map(({ name, attributes }) => (
			<div key={name} {...attributes}>
				<div
					aria-label={name}
					className="flex h-full flex-col gap-4 bg-page p-6 text-text"
					role="group"
				>
					<span className="text-quiet text-sm">{name}</span>
					<Story />
				</div>
			</div>
		))}
	</div>
);
