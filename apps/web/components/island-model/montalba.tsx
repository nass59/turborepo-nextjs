import { makeRandom } from "../archipelago/terrain";
import { Ground, House, Palm, Rock, Smoke, Tree } from "./drawing";

const MIDDLE = 300;
const ROWS = 9;

/** The middle of the waterfall at this height, and half its width. */
const waterfall = (y: number) => ({ x: 306 + (y - 160) * 0.05, width: 12 + (y - 160) * 0.07 });

/** The forest, from the crater down to the beach. The trees of a row overlap the ones behind. */
function growForest() {
	const random = makeRandom(11);

	return Array.from({ length: ROWS }, (_, row) => {
		const down = row / (ROWS - 1);
		const half = 54 + 122 * down ** 1.35;
		const count = 4 + Math.round(down * 8);

		return Array.from({ length: count + 1 }, (_, i) => {
			const across = (i / count) * 2 - 1;

			return {
				x: Math.round(MIDDLE + across * half + (random() - 0.5) * 10),
				// A row bends around the volcano.
				y: Math.round(182 + down * 138 + (1 - across ** 2) * 22 * down + random() * 6),
				size: 13 + Math.round(random() * 6),
				light: random() > 0.55 + across * 0.3,
			};
		});
	})
		.flat()
		.filter(({ x, y, size }) => Math.abs(x - waterfall(y).x) > waterfall(y).width + size * 0.55);
}

const FOREST = growForest();

const SPRINGS = [
	{ x: 132, y: 322, size: 17 },
	{ x: 168, y: 344, size: 21 },
];

/** A hot pool in its ring of stones, with its steam. */
function Spring({ x, y, size }: (typeof SPRINGS)[number]) {
	const stones = Array.from({ length: 9 }, (_, i) => (i / 9) * Math.PI * 2);

	return (
		<g transform={`translate(${x} ${y})`}>
			<ellipse className="fill-mint" rx={size} ry={size * 0.42} />
			{stones.map((angle) => (
				<Rock
					key={angle}
					size={5}
					x={Math.round(Math.cos(angle) * size)}
					y={Math.round(Math.sin(angle) * size * 0.42) + 2}
				/>
			))}
			<Smoke size={9} x={0} y={-2} />
		</g>
	);
}

export const montalba = (
	<>
		<Smoke size={30} x={300} y={120} />
		<Ground grass={196} width={216} x={300} y={314} />
		<path
			className="fill-shade"
			d="M112 322C190 290 226 210 252 150h96c26 60 62 140 140 172q-188 80-376 0z"
		/>
		<path
			className="fill-soil"
			d="M224 206l28-90 14 7 14-9 18 6 20-7 16 8 12-6 32 92-26-8-22 9-24-10-24 9-28-9z"
		/>
		<path className="fill-depth opacity-20" d="M318 113l16 8 12-6 32 92-26-8-22 9z" />
		<path className="fill-coral" d="M264 126q36-14 70 0-34 17-70 0z" />
		<path className="fill-sun" d="M284 126q16-7 32 0-16 8-32 0z" />
		{FOREST.map((tree) => (
			<Tree {...tree} key={`${tree.x},${tree.y}`} />
		))}
		<path className="fill-mint" d="M296 164q10-12 20 0-4 50 8 90t14 94h-46q12-54 4-94t0-90z" />
		<path
			className="fill-foam"
			d="M300 162q4-3 7-2-2 50 6 94t4 94h-19q14-56 5-94t-3-92zM311 161l3 2q-3 50 8 91t10 94h-9q-1-54-8-94t-4-93z"
		/>
		<ellipse className="fill-foam" cx="315" cy="350" rx="38" ry="12" />
		<ellipse className="fill-mint" cx="315" cy="352" rx="30" ry="8" />
		{SPRINGS.map((spring) => (
			<Spring {...spring} key={spring.x} />
		))}
		<Palm x={452} y={318} />
		<Palm scale={1.2} x={484} y={326} />
		<House height={14} roof="fill-coral" wall="fill-wall" x={244} y={366} />
		<House height={14} roof="fill-coral" wall="fill-dusk" x={380} y={362} />
		<Palm scale={1.1} x={424} y={358} />
	</>
);
