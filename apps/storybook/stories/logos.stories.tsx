import type { Meta, StoryObj } from "@storybook/react-vite";
import { AirlineLogo } from "@workspace/design-system/logos/airline-logo";
import { IslandLogo } from "@workspace/design-system/logos/island-logo";
import { SPARE_LOGOS, SpareLogo } from "@workspace/design-system/logos/spare-logos";
import { TitleLogo } from "@workspace/design-system/logos/title-logo";
import type { ReactNode } from "react";

const ISLANDS = [
	"maravelle",
	"soleya",
	"montalba",
	"brisa-cay",
	"cocorane",
	"isla-perdida",
] as const;

const meta = {
	title: "Logos",
	parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

const OnTheSea = ({ children }: { children: ReactNode }) => (
	<div className="grid items-center gap-12 bg-field p-12 text-on-field md:grid-cols-2">
		{children}
	</div>
);

export const OnTheSite: Story = {
	render: () => (
		<OnTheSea>
			<TitleLogo />
			<div className="h-16">
				<AirlineLogo />
			</div>
			{ISLANDS.map((island) => (
				<IslandLogo full island={island} key={island} />
			))}
		</OnTheSea>
	),
};

export const OnTheMap: Story = {
	render: () => (
		<OnTheSea>
			{ISLANDS.map((island) => (
				<div className="w-40" key={island}>
					<IslandLogo island={island} />
				</div>
			))}
		</OnTheSea>
	),
};

/** Liked but not chosen: take one from here before drawing a new one. */
export const Saved: Story = {
	render: () => (
		<OnTheSea>
			{SPARE_LOGOS.map((logo) => (
				<figure key={logo.name}>
					<SpareLogo {...logo} />
					<figcaption className="pt-2 text-sm">{logo.name}</figcaption>
				</figure>
			))}
		</OnTheSea>
	),
};
