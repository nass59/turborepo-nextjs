import type { Decorator } from "@storybook/react-vite";

const LOOKS = [
	{ name: "Light", attributes: {} },
	{ name: "Dark", attributes: { className: "dark" } },
	{ name: "X-ray", attributes: { "data-xray": "" } },
];

/** Draws the story three times, in light, dark and X-ray, so one look can't be forgotten. */
export const inEveryLook: Decorator = (Story) => (
	<div className="grid font-sans md:grid-cols-3">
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
