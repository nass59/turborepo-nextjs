import { makeRandom } from "../archipelago/terrain";
import { type At, Ground, Palm, type Paint, Tree } from "./drawing";

const CORALS: Paint[] = ["fill-coral", "fill-rose", "fill-sun", "fill-coral", "fill-wall"];

/** Corals that reach the surface, all along the reef. */
function growReef() {
	const random = makeRandom(5);

	return Array.from({ length: 58 }, (_, i) => {
		const angle = (i / 58) * Math.PI * 2;
		const out = 0.97 + random() * 0.06;

		return {
			x: Math.round(300 + Math.cos(angle) * 220 * out),
			y: Math.round(322 + Math.sin(angle) * 64 * out),
			size: 4 + Math.round(random() * 4),
			paint: CORALS[Math.floor(random() * CORALS.length)] ?? "fill-coral",
		};
	});
}

const REEF = growReef();

/** The forest, from the furthest tree to the nearest. */
const FOREST = [
	{ x: 292, y: 262, size: 20, light: true },
	{ x: 262, y: 276, size: 20 },
	{ x: 322, y: 274, size: 22 },
	{ x: 292, y: 284, size: 23, light: true },
	{ x: 240, y: 296, size: 19, light: true },
	{ x: 348, y: 294, size: 20 },
	{ x: 268, y: 304, size: 21 },
	{ x: 318, y: 304, size: 23, light: true },
	{ x: 292, y: 314, size: 19 },
];

type TurtleProps = At & { turn?: number };

/** Seen from above, with its head to the right. */
function Turtle({ x, y, turn = 0 }: TurtleProps) {
	return (
		<g transform={`translate(${x} ${y}) scale(1 .7) rotate(${turn})`}>
			<path
				className="fill-leaf"
				d="M4-5l8-9 3 3-6 10zM4 5l8 9 3-3-6-10zM-6-5l-8-6-1 4 6 5zM-6 5l-8 6-1-4 6-5z"
			/>
			<circle className="fill-leaf" cx="13" r="4" />
			<ellipse className="fill-shade" rx="11" ry="9" />
			<ellipse className="fill-land" cx="-1" cy="-1" rx="6" ry="5" />
		</g>
	);
}

export const islaPerdida = (
	<>
		<ellipse className="fill-foam" cx="300" cy="322" rx="226" ry="68" />
		<ellipse className="fill-mint" cx="300" cy="322" rx="212" ry="59" />
		{REEF.map(({ x, y, size, paint }) => (
			<ellipse className={paint} cx={x} cy={y} key={`${x},${y}`} rx={size} ry={size * 0.65} />
		))}
		<Ground grass={86} width={108} x={296} y={314} />
		<Palm scale={1.4} x={246} y={294} />
		<Palm scale={1.5} x={336} y={290} />
		{FOREST.map((tree) => (
			<Tree {...tree} key={`${tree.x},${tree.y}`} />
		))}
		<Palm scale={1.2} x={222} y={322} />
		<Palm scale={1.3} x={372} y={326} />
		<Turtle turn={-70} x={270} y={336} />
		<Turtle turn={-100} x={300} y={341} />
		<Turtle turn={-80} x={330} y={336} />
		<Turtle turn={20} x={150} y={330} />
		<Turtle turn={200} x={442} y={318} />
	</>
);
