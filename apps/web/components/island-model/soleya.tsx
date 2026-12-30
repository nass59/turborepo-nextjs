import { Ground, House, Jetty, type Paint, Palm, Parasol, Rowboat } from "./drawing";

const PAINTS: Paint[] = ["fill-coral", "fill-sun", "fill-sea", "fill-rose"];

/** Parasols along the beach that faces the visitor. The jetty has the gap. */
const PARASOLS = [138, 172, 206, 282, 316, 352, 388, 424, 458].map((x, i) => ({
	x,
	y: 348 - ((x - 300) / 30) ** 2 * 0.62 + (i % 2) * 5,
	paint: PAINTS[i % PAINTS.length] ?? "fill-coral",
}));

/** And along the other one, seen between the palms. */
const FAR_PARASOLS = [170, 236, 296, 362, 428].map((x, i) => ({
	x,
	y: 270 + ((x - 300) / 30) ** 2 * 0.35,
	paint: PAINTS[(i + 2) % PAINTS.length] ?? "fill-coral",
}));

const HOUSES = [
	{ x: 158, y: 304, wall: "fill-wall" },
	{ x: 238, y: 296, wall: "fill-mint" },
	{ x: 330, y: 292, wall: "fill-wall" },
	{ x: 410, y: 300, wall: "fill-sun" },
	{ x: 200, y: 330, wall: "fill-wall" },
	{ x: 372, y: 328, wall: "fill-mint" },
] as const;

export const soleya = (
	<>
		<Ground depth={0.24} grass={186} width={232} x={300} y={308} />
		{FAR_PARASOLS.map((parasol) => (
			<Parasol {...parasol} key={parasol.x} />
		))}
		{[116, 198, 268, 392, 470].map((x, i) => (
			<Palm key={x} scale={1.15 + (i % 3) * 0.2} x={x} y={292 + (i % 2) * 6} />
		))}
		{HOUSES.slice(0, 4).map((house) => (
			<House {...house} height={13} key={house.x} roof="fill-earth" size={15} />
		))}
		<path
			className="fill-none stroke-sun"
			d="M112 312q47-14 94 0t94 0 94 0 94 0"
			strokeLinecap="round"
			strokeWidth="6"
		/>
		{HOUSES.slice(4).map((house) => (
			<House {...house} height={13} key={house.x} roof="fill-earth" size={15} />
		))}
		<Jetty length={44} x={246} y={352} />
		<Rowboat paint="fill-sun" x={318} y={384} />
		<Rowboat paint="fill-coral" x={232} y={382} />
		{PARASOLS.map((parasol) => (
			<Parasol {...parasol} key={parasol.x} />
		))}
		<Palm scale={1.3} x={102} y={326} />
		<Palm scale={1.4} x={494} y={326} />
		{/* The sandbank, a short walk through the shallow water. */}
		<ellipse className="fill-mint" cx="430" cy="378" rx="66" ry="17" />
		<ellipse className="fill-sand" cx="430" cy="377" rx="46" ry="9" />
		<Parasol paint="fill-sun" x={432} y={378} />
	</>
);
