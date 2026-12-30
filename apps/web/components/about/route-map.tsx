import { AIR_ROUTES, findIsland, ISLANDS, type IslandSlug } from "@/lib/islands";

const placeOf = (slug: IslandSlug) => (findIsland(slug) ?? ISLANDS[0]).place;

/** Where an Island's code is written: on the side its Air routes don't cross. */
function labelAt({ east, south }: { east: number; south: number }) {
	const isBase = east === 0 && south === 0;

	if (isBase) {
		return { x: -16, y: -19 };
	}

	return { x: 0, y: south > 50 ? 24 : -16 };
}

/** Every Air route, with the Islands where they really lie. Decorative: the list beside it says the same. */
export function RouteMap() {
	return (
		<svg aria-hidden className="block w-full rounded-panel bg-field" viewBox="-150 -160 290 270">
			{AIR_ROUTES.map(([from, to]) => {
				const a = placeOf(from);
				const b = placeOf(to);

				return (
					<path
						className="fill-none stroke-on-field"
						d={`M${a.east} ${a.south}L${b.east} ${b.south}`}
						key={`${from}-${to}`}
						strokeDasharray="4 4"
						strokeWidth="1.5"
					/>
				);
			})}
			{ISLANDS.map(({ slug, code, place }, index) => (
				<g key={slug} transform={`translate(${place.east} ${place.south})`}>
					<circle className="fill-disc" r={index === 0 ? 15 : 11} />
					<circle className="fill-land" r={index === 0 ? 9 : 6} />
					<text className="fill-on-field font-bold text-sm" textAnchor="middle" {...labelAt(place)}>
						{code}
					</text>
				</g>
			))}
		</svg>
	);
}
