import { Ground, Hill, House, Jetty, type Paint, Palm, Rowboat } from "./drawing";

const WALLS: Paint[] = ["fill-coral", "fill-rose", "fill-sun", "fill-mint", "fill-wall"];

/** The rows of the town, from the top of the hill to the beach. Each leaves room for the city hall and its steps. */
const ROWS = [
	{ y: 226, from: 178, to: 334, free: 0 },
	{ y: 246, from: 152, to: 362, free: 0 },
	{ y: 268, from: 128, to: 386, free: 44 },
	{ y: 291, from: 112, to: 404, free: 54 },
	{ y: 314, from: 116, to: 400, free: 42 },
	{ y: 336, from: 146, to: 366, free: 20 },
];
const MIDDLE = 258;
const APART = 29;

const TOWN = ROWS.flatMap(({ y, from, to, free }, row) =>
	Array.from({ length: Math.floor((to - from) / APART) + 1 }, (_, i) => ({
		x: from + i * APART + (row % 2) * 6,
		y: y + ((i * 5 + row) % 3) * 3,
		height: 17 + ((i * 3 + row * 2) % 4) * 3,
		wall: WALLS[(i * 2 + row) % WALLS.length] ?? "fill-wall",
	})).filter(({ x }) => Math.abs(x - MIDDLE) >= free),
);

const isBehindCityHall = ({ y }: { y: number }) => y < 262;

const STALLS: Paint[] = ["fill-coral", "fill-sun", "fill-mint", "fill-rose"];

/** At the top of the town. */
function Church() {
	return (
		<g transform="translate(232 214)">
			<path className="fill-wall" d="M8 0v-32h34v32z" />
			<path className="fill-depth opacity-20" d="M8 0v-32h34v32z" />
			<path className="fill-coral" d="M8-30v-16h30l8 16z" />
			<path className="fill-wall" d="M-10-4v-54h20v58z" />
			<path className="fill-depth opacity-20" d="M2-1v-57h8v58z" />
			<path className="fill-window" d="M-4-38v-8q4-6 8 0v8z" />
			<path className="fill-sun" d="M-11-58q0-15 11-19 11 4 11 19z" />
		</g>
	);
}

/** Two wings, a porch with columns, and a clock tower with a flag. It faces the harbour. */
function CityHall() {
	return (
		<g transform="translate(258 300)">
			<path className="fill-dusk" d="M-50 0h100v7h-100z" />
			<path className="fill-wall" d="M-45 0v-32h90v32z" />
			<path className="fill-coral" d="M-49-32l8-11h82l8 11z" />
			<path
				className="fill-window"
				d="M-38-9v-12h7v12zM-26-9v-12h7v12zM19-9v-12h7v12zM31-9v-12h7v12z"
			/>
			<path className="fill-wall" d="M-11-32v-38h22v38z" />
			<path className="fill-mint" d="M-14-70l14-20 14 20z" />
			<path className="fill-none stroke-window" d="M0-88v-18" strokeWidth="2" />
			<path className="fill-sun" d="M1-106h14v9h-14z" />
			<circle className="fill-window" cy="-57" r="6" />
			<path className="fill-soil" d="M-14-27h28v27h-28z" />
			<path
				className="fill-foam"
				d="M-15 0v-27h5v27zM-6 0v-27h4v27zM2 0v-27h4v27zM10 0v-27h5v27z"
			/>
			<path className="fill-dusk" d="M-19-27l19-9 19 9z" />
		</g>
	);
}

/** Wide steps from the city hall down to the harbour. */
function Steps() {
	return (
		<g transform="translate(258 308)">
			<path className="fill-dusk" d="M-13 0h26l12 44h-28z" />
			<path
				className="fill-none stroke-wall"
				d="M-12 5h27M-11 12h28M-10 19h29M-8 26h29M-7 33h30M-5 40h30"
				strokeWidth="3"
			/>
		</g>
	);
}

/** A quay with the market, a jetty with boats, and strings of lights above. */
function Harbour() {
	return (
		<g>
			<path className="fill-earth" d="M232 362v9l110 0 34-17v-9z" />
			<path className="fill-dusk" d="M232 362l28-14h116l-34 14z" />
			{STALLS.map((paint, i) => (
				<g key={paint} transform={`translate(${262 + i * 23 + (i > 1 ? 14 : 0)} 358)`}>
					<path className="fill-soil" d="M-7-8h14v8h-14z" />
					<path className="fill-wall" d="M-10-9l3-8h14l3 8z" />
					<path className={paint} d="M-4-9l1-8h6l1 8z" />
				</g>
			))}
			<Rowboat paint="fill-coral" x={392} y={359} />
			<Jetty length={56} x={330} y={360} />
			<Rowboat paint="fill-rose" x={328} y={386} />
			<Rowboat paint="fill-sun" x={428} y={376} />
			<path
				className="fill-none stroke-window"
				d="M238 366v-34M346 366v-34M384 391v-34"
				strokeWidth="2"
			/>
			<path
				className="fill-none stroke-sun"
				d="M238 332q54 20 108 0 16 18 38 25"
				strokeDasharray="0 8"
				strokeLinecap="round"
				strokeWidth="5"
			/>
		</g>
	);
}

export const maravelle = (
	<g transform="translate(24 -10)">
		<Ground grass={184} width={204} x={262} y={296} />
		<Hill height={96} width={164} x={258} y={296} />
		<Palm x={92} y={296} />
		<Palm x={424} y={286} />
		<Palm scale={0.8} x={446} y={300} />
		<Church />
		{TOWN.filter(isBehindCityHall).map((house) => (
			<House {...house} key={`${house.x},${house.y}`} roof="fill-coral" />
		))}
		<Steps />
		<CityHall />
		{TOWN.filter((house) => !isBehindCityHall(house)).map((house) => (
			<House {...house} key={`${house.x},${house.y}`} roof="fill-coral" />
		))}
		<Harbour />
		<Palm scale={0.9} x={128} y={346} />
	</g>
);
