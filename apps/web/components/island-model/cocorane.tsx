import { Ground, Hill, House, Palm, Tree } from "./drawing";

/** The hills, the furthest first. The front one is low, so that the others show behind it. */
const HILLS = [
	{ x: 398, y: 306, width: 122, height: 158 },
	{ x: 198, y: 306, width: 112, height: 132 },
	{ x: 296, y: 326, width: 128, height: 84 },
];

/** Cocoa in rows that follow the slope of a hill, and the forest at its top. */
function Plantation({ x, y, width, height }: (typeof HILLS)[number]) {
	// The highest row first: it is the furthest.
	const rows = [0.64, 0.42, 0.2].map((up) => ({
		up,
		// A little less than the width of the hill at this height.
		half: width * 0.8 * (1 - up ** 1.7),
	}));

	return (
		<g transform={`translate(${x} ${y})`}>
			{[-1, 1, 0].map((side) => (
				<Tree
					key={side}
					light={side < 1}
					size={side ? 14 : 18}
					x={side * 17}
					y={-height * 0.86 + (side ? 6 : 8)}
				/>
			))}
			{rows.map(({ up, half }) => {
				const count = Math.round(half / 9.5);

				return Array.from({ length: count + 1 }, (_, i) => {
					const across = (i / count) * 2 - 1;

					return (
						<Tree
							key={`${up},${i}`}
							light={across < 0.35}
							size={7}
							x={Math.round(across * half)}
							y={Math.round(-height * up + (1 - across ** 2) * width * 0.16)}
						/>
					);
				});
			})}
		</g>
	);
}

/** A long hall, a chimney, copper stills and barrels. */
function Distillery() {
	return (
		<g transform="translate(392 356)">
			<path className="fill-soil" d="M-30-34v-52h14v52z" />
			<path className="fill-wall" d="M-32-86h18v6h-18z" />
			<path className="fill-coral" d="M-44 0v-32h72v32z" />
			<path className="fill-earth" d="M-50-31l10-16h64l10 16z" />
			<path className="fill-soil" d="M-50-31h84v4h-84zM-14 0v-20h14v20z" />
			<path className="fill-window" d="M-34-10v-10h11v10zM9-10v-10h11v10z" />
			{[42, 60].map((x) => (
				<path className="fill-sun" d={`M${x - 8} 0v-14q0-8 6-10v-10h4v10q6 2 6 10v14z`} key={x} />
			))}
			<path className="fill-earth" d="M-41 10v-14h12v14zM-26 10v-14h12v14z" />
			<path className="fill-soil" d="M-41 1h12v3h-12zM-26 1h12v3h-12z" />
		</g>
	);
}

/** The terraces where the cocoa dries. */
function DryingTerraces() {
	return [0, 1, 2].map((i) => (
		<g key={i} transform={`translate(${158 + i * 40} ${338 + i * 9})`}>
			<path className="fill-none stroke-soil" d="M-14-3v11M4 6v11M20-2v11" strokeWidth="3" />
			<path className="fill-dusk" d="M-17-4l20-10 20 10-20 10z" />
			<path className="fill-earth" d="M-11-4l14-7 14 7-14 7z" />
		</g>
	));
}

export const cocorane = (
	<>
		<Ground grass={204} width={222} x={300} y={312} />
		{HILLS.map((hill) => (
			<g key={hill.x}>
				<Hill {...hill} paint="fill-soil" />
				<Plantation {...hill} />
			</g>
		))}
		<Palm x={96} y={318} />
		<Palm scale={1.1} x={120} y={334} />
		<Palm x={500} y={322} />
		<House height={16} roof="fill-earth" wall="fill-wall" x={278} y={372} />
		<House height={16} roof="fill-earth" wall="fill-sun" x={314} y={376} />
		<DryingTerraces />
		<Distillery />
	</>
);
