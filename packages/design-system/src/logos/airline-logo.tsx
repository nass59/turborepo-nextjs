import type { ReactNode } from "react";
import { LETTERS } from "@workspace/design-system/lib/logo-letters";
import { CREAM, INK } from "@workspace/design-system/logos/parts";

/** A plane from above, flying up. */
export const PLANE =
	"M0-13C2.200-13 2.800-9.500 2.800-6V-2.500L13 4V7.500L2.800 4.500V9L6 11.500V13.500L0 12-6 13.500V11.500L-2.800 9V4.500L-13 7.500V4L-2.800-2.500V-6C-2.800-9.500-2.200-13 0-13z";

/** Three feathers of a pilot's badge, to the right. */
const FEATHERS = "M20-11H56Q53-2 45-2H20zM20 1H46Q43 9 36 9H20zM18 12H34Q31 18 26 18H15z";

/** From the sun to the sea, the long way round: the colours of the ring. */
const RING = [
	"#ffc93c",
	"#ffb53c",
	"#ff9f43",
	"#ff8a4c",
	"#f97350",
	"#ee5d43",
	"#e4513a",
	"#d9467e",
	"#b04a9a",
	"#7a5cc0",
	"#3f7fd0",
	"#35b6c6",
];

const round = (n: number) => n.toFixed(2);
const on = (radius: number, turn: number) => {
	const angle = ((turn - 90) * Math.PI) / 180;

	return `${round(radius * Math.cos(angle))} ${round(radius * Math.sin(angle))}`;
};

/** Twelve blades around the badge, each a little turned, like the inside of an engine. */
export const Blades = ({ inner, outer }: { inner: number; outer: number }) =>
	RING.map((colour, i) => (
		<path
			d={`M${on(inner, i * 30)}L${on(outer, i * 30 + 10)}A${outer} ${outer} 0 0 1 ${on(outer, i * 30 + 35)}L${on(inner, i * 30 + 25)}A${inner} ${inner} 0 0 0 ${on(inner, i * 30)}z`}
			fill={colour}
			key={colour}
		/>
	));

/** An N whose last stroke leaves the ground, with a plane at its end. */
export const TakingOff = ({ colour, plane }: { colour: string; plane: string }) => (
	<>
		<path
			d="M-8 11V-9L8 11V-10"
			fill="none"
			stroke={colour}
			strokeLinejoin="bevel"
			strokeWidth="5"
		/>
		<path d={PLANE} fill={plane} transform="translate(8 -13) scale(0.62)" />
	</>
);

/** A pilot's wings around a badge. */
export const Wings = ({ children }: { children: ReactNode }) => (
	<g transform="translate(178 30)">
		<g transform="translate(8 0)">
			<path d={FEATHERS} fill="currentColor" />
		</g>
		<g transform="translate(-8 0)">
			<path d={FEATHERS} fill="currentColor" transform="scale(-1 1)" />
		</g>
		{children}
	</g>
);

/** An engine whose blades turn when the link around it, a `group`, is pointed at: Turborepo. The N takes off: Next.js. */
const Engine = () => (
	<>
		<circle fill={INK} r="28" />
		<g className="logo-blades group-hover:rotate-180">
			<Blades inner={20} outer={27} />
		</g>
		<g transform="translate(-1 2) scale(0.88)">
			<TakingOff colour={CREAM} plane={CREAM} />
		</g>
	</>
);

/** The airline's logo. A phone has only room for the wings. Decorative: whoever shows it writes the name as text. */
export function AirlineLogo() {
	return (
		<>
			<svg
				aria-hidden
				className="hidden h-full w-auto overflow-visible md:block"
				viewBox="0 0 438 60"
			>
				<path d={LETTERS.next.join("")} fill="currentColor" />
				<Wings>
					<Engine />
				</Wings>
				<path d={LETTERS.airlines.join("")} fill="currentColor" transform="translate(18 0)" />
			</svg>
			<svg
				aria-hidden
				className="block h-full w-auto overflow-visible md:hidden"
				viewBox="112 0 132 60"
			>
				<Wings>
					<Engine />
				</Wings>
			</svg>
		</>
	);
}
