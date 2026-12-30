import { useId } from "react";

// The pieces the Logos are drawn with. A Logo is a picture: it has its own colours, the same by day and by night.

export const INK = "#10333b";
export const NAVY = "#101d4d";
export const CREAM = "#fff8e7";
export const SUN = "#ffc93c";
export const RED = "#e4513a";

type LettersProps = {
	/** Outlines, one for each part of the word. */
	letters: string[];
	/** One fill for all, or one for each part. */
	fill: string | ((i: number) => string);
	/** Outlines from the outside in: colour and width. */
	edges: [string, number][];
	/** The side of the letters, which goes down and to the right. */
	depth?: { x: number; y: number; colour: string; edge?: number };
};

/** A word with its outlines and its side, like painted letters cut out of wood. */
export function Letters({ letters, fill, edges, depth }: LettersProps) {
	const id = useId();
	const steps = depth ? Math.ceil(Math.max(Math.abs(depth.x), Math.abs(depth.y)) / 1.5) : 0;
	const outer = edges[0];

	return (
		<>
			<defs>
				<path d={letters.join("")} id={id} />
			</defs>
			{depth &&
				outer &&
				[0, 1].map((layer) =>
					Array.from({ length: steps }, (_, i) => {
						const at = (steps - i) / steps;
						const colour = layer === 0 ? outer[0] : depth.colour;

						return (
							<use
								fill={colour}
								href={`#${id}`}
								key={`${layer},${at}`}
								stroke={colour}
								strokeLinejoin="round"
								strokeWidth={layer === 0 ? outer[1] : (depth.edge ?? edges.at(-1)?.[1] ?? 0)}
								x={depth.x * at}
								y={depth.y * at}
							/>
						);
					}),
				)}
			{edges.map(([colour, width]) => (
				<use
					fill={colour}
					href={`#${id}`}
					key={colour + width}
					stroke={colour}
					strokeLinejoin="round"
					strokeWidth={width}
				/>
			))}
			{typeof fill === "string" ? (
				<use fill={fill} href={`#${id}`} />
			) : (
				letters.map((letter, i) => <path d={letter} fill={fill(i)} key={letter} />)
			)}
		</>
	);
}

/** Our plane, flying to the right. */
export function PlaneMark({
	x,
	y,
	turn = -14,
	size = 0.62,
}: {
	x: number;
	y: number;
	turn?: number;
	size?: number;
}) {
	return (
		<g strokeLinejoin="round" transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
			<path
				d="M-78-6l-16-36h18l24 32zM4-16l26-20h12l-10 20zM-88-8q50-14 120-12 40 2 52 18-8 14-44 15-70 2-128-21zM-16 2l-26 26h16L20 4z"
				fill={NAVY}
				stroke={NAVY}
				strokeWidth="14"
			/>
			<path d="M-78-6l-16-36h18l24 32z" fill={RED} />
			<path d="M4-16l26-20h12l-10 20z" fill="#e3cfa6" />
			<path d="M-88-8q50-14 120-12 40 2 52 18-8 14-44 15-70 2-128-21z" fill={CREAM} />
			<path d="M-72-1Q0 6 82 0q-10 13-42 13-62 1-112-14z" fill={RED} />
			<path
				d="M52-14q12 2 18 9l-18-1zM-36-10h7v7h-7zM-22-11h7v7h-7zM-8-11h7v7h-7zM6-11h7v7H6zM20-11h7v7h-7zM34-11h7v7h-7z"
				fill="#24505a"
			/>
			<path d="M-16 2l-26 26h16L20 4z" fill={SUN} />
		</g>
	);
}
