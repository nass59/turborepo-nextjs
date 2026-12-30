// The pieces every Island's drawing is built from. A piece stands on the ground at x, y.
export type At = { x: number; y: number };

export type Paint =
	| "fill-wall"
	| "fill-coral"
	| "fill-sun"
	| "fill-mint"
	| "fill-rose"
	| "fill-soil"
	| "fill-earth"
	| "fill-sea"
	| "fill-dusk";

type HouseProps = At & {
	/** Half its width. */
	size?: number;
	height: number;
	wall: Paint;
	roof: Paint;
};

/** A house seen from a corner: two walls and a pointed roof. */
export function House({ x, y, size = 13, height, wall, roof }: HouseProps) {
	const half = size / 2;
	const eaves = size + 3;
	const low = half - 2;
	const top = height + size * 1.5;

	return (
		<g transform={`translate(${x} ${y})`}>
			<path
				className={wall}
				d={`M0 0l${-size} ${-half}v${-height}l${size} ${half}l${size} ${-half}v${height}z`}
			/>
			<path className="fill-depth opacity-20" d={`M0 0v${-height}l${size} ${-half}v${height}z`} />
			<path
				className="fill-window"
				d={`M${-half - 2} ${-height * 0.45 - 3}v-6l4 2v6zM${half - 2} ${-height * 0.45 - 1}v-6l4-2v6z`}
			/>
			<path
				className={roof}
				d={`M0 ${-height + 3}L${-eaves} ${-height - low}L0 ${-top}L${eaves} ${-height - low}z`}
			/>
			<path
				className="fill-depth opacity-20"
				d={`M0 ${-height + 3}L0 ${-top}L${eaves} ${-height - low}z`}
			/>
		</g>
	);
}

type PalmProps = At & {
	scale?: number;
	/** How far the wind bends it, in degrees. */
	lean?: number;
};

export function Palm({ x, y, scale = 1, lean = 0 }: PalmProps) {
	return (
		<g transform={`translate(${x} ${y}) skewX(${-lean}) scale(${scale})`}>
			<path className="fill-none stroke-earth" d="M0 0q8-22 2-46" strokeWidth="5" />
			<path
				className="fill-shade"
				d="M2-46q-12-16-30-4 16-4 30 4zM2-46q14-16 30-2-16-4-30 2zM2-46q-4-20 10-26-2 14-10 26z"
			/>
			<path
				className="fill-leaf"
				d="M2-46q-20-4-26 16 12-14 26-16zM2-46q20-2 24 18-10-14-24-18zM2-46q-16-18-18-20 16 0 18 20z"
			/>
		</g>
	);
}

/** The round top of a tree or a bush, with its lit side. */
export function Tree({ x, y, size, light = false }: At & { size: number; light?: boolean }) {
	return (
		<g transform={`translate(${x} ${y}) scale(${size / 10})`}>
			<path className={light ? "fill-land" : "fill-shade"} d="M-10-7l5-9 8-2 7 7-1 8-7 5-9-1z" />
			<path className={light ? "fill-leaf" : "fill-land"} d="M-10-7l5-9 8-2-2 8-7 4z" />
		</g>
	);
}

type HillProps = At & {
	/** Half its width. */
	width: number;
	height: number;
	paint?: "fill-land" | "fill-soil";
};

/** A round hill, lit from the left. */
export function Hill({ x, y, width, height, paint = "fill-land" }: HillProps) {
	const low = width * 0.28;

	return (
		<g transform={`translate(${x} ${y})`}>
			<path
				className={paint}
				d={`M${-width} 0C${-width * 0.6} ${-height * 1.3} ${width * 0.6} ${-height * 1.3} ${width} 0Q0 ${low * 2} ${-width} 0z`}
			/>
			<path
				className="fill-depth opacity-20"
				d={`M${width * 0.05} ${-height * 0.975}C${width * 0.5} ${-height * 0.9} ${width * 0.8} ${-height * 0.4} ${width} 0Q${width * 0.6} ${low * 0.8} ${width * 0.2} ${low * 0.96}Q${width * 0.45} ${-height * 0.4} ${width * 0.05} ${-height * 0.975}z`}
			/>
		</g>
	);
}

export function Sailboat({ x, y }: At) {
	return (
		<g transform={`translate(${x} ${y})`}>
			<path className="fill-foam" d="M2-6v-40l24 36zM-2-8v-30l-16 28z" />
			<path className="fill-coral" d="M-24-5h52l-9 12h-34z" />
		</g>
	);
}

/** A small open boat, in the water or pulled up on the sand. */
export function Rowboat({ x, y, paint }: At & { paint: Paint }) {
	return (
		<g transform={`translate(${x} ${y})`}>
			<path className={paint} d="M-15-5h32l-7 9h-19z" />
			<path className="fill-wall" d="M-15-5q15-7 32 0-16 5-32 0z" />
			<path className="fill-earth" d="M-10-5q11-4 22 0-11 3-22 0z" />
		</g>
	);
}

/** A jetty on its posts, away from the beach and towards the visitor. `length` is how far to the right it goes. */
export function Jetty({ x, y, length }: At & { length: number }) {
	const posts = [0.3, 0.65, 1].map((part) => part * length);

	return (
		<g transform={`translate(${x} ${y})`}>
			{posts.map((at) => (
				<path
					className="fill-none stroke-soil"
					d={`M${at} ${at / 2}v12M${at - 14} ${at / 2 + 7}v12`}
					key={at}
					strokeWidth="3"
				/>
			))}
			<path
				className="fill-earth"
				d={`M0 0l${length} ${length / 2}l-14 7l${-length} ${-length / 2}z`}
			/>
		</g>
	);
}

export function Parasol({ x, y, paint }: At & { paint: Paint }) {
	return (
		<g transform={`translate(${x} ${y})`}>
			<path className={paint} d="M6 2l12-3 5 3-12 3z" />
			<path className="fill-none stroke-dusk" d="M0 0v-18" strokeWidth="2" />
			<path className={paint} d="M-14-14Q-10-27 0-28 10-27 14-14 0-8-14-14z" />
			<path className="fill-foam" d="M-5-12Q-4-25 0-28 4-25 5-12 0-10-5-12z" />
		</g>
	);
}

export function Rock({ x, y, size }: At & { size: number }) {
	return (
		<g transform={`translate(${x} ${y}) scale(${size / 10})`}>
			<path className="fill-rock" d="M-10 2l3-9 8-3 8 5 1 7-8 3z" />
			<path className="fill-depth opacity-20" d="M10 2l-1-7-7 1-1 9z" />
		</g>
	);
}

/** Puffs that rise from x, y and drift to the left. `size` is the width of the biggest. */
export function Smoke({ x, y, size }: At & { size: number }) {
	return (
		<g className="fill-foam" transform={`translate(${x} ${y}) scale(${size / 10})`}>
			<circle cy="-3" r="3.4" />
			<circle cx="2" cy="-8" r="4.2" />
			<circle cx="-3" cy="-13" r="5" />
			<circle cx="-7" cy="-20" r="3.6" />
			<circle cx="-12" cy="-25" r="2.2" />
		</g>
	);
}

type GroundProps = At & {
	/** Half its width. */
	width: number;
	/** Half the width of the grass, when there is some. */
	grass?: number;
	/** How deep it is, for a width of 1. */
	depth?: number;
};

/** Flat ground and the shallow water around it, seen at the same angle as everything else. */
export function Ground({ x, y, width, grass = 0, depth = 0.34 }: GroundProps) {
	const deep = width * depth;

	return (
		<>
			<ellipse className="fill-mint" cx={x} cy={y + 4} rx={width + 28} ry={deep + 15} />
			<ellipse className="fill-foam" cx={x} cy={y + 3} rx={width + 7} ry={deep + 5} />
			<ellipse className="fill-earth" cx={x} cy={y + 4} rx={width} ry={deep} />
			<ellipse className="fill-sand" cx={x} cy={y} rx={width} ry={deep} />
			{grass > 0 && (
				<ellipse className="fill-land" cx={x} cy={y - 2} rx={grass} ry={grass * depth} />
			)}
		</>
	);
}

/** The airline's turboprop, flying to the right. */
export function Plane({ x, y, scale = 1 }: At & { scale?: number }) {
	return (
		<g transform={`translate(${x} ${y}) rotate(-8) scale(${scale})`}>
			<path className="fill-coral" d="M-78-6l-16-36h18l24 32z" />
			<path className="fill-dusk" d="M4-16l26-20h12l-10 20z" />
			<path className="fill-wall" d="M-88-8q50-14 120-12 40 2 52 18-8 14-44 15-70 2-128-21z" />
			<path className="fill-coral" d="M-72-1Q0 6 82 0q-10 13-42 13-62 1-112-14z" />
			<path
				className="fill-window"
				d="M52-14q12 2 18 9l-18-1zM-36-10h7v7h-7zM-22-11h7v7h-7zM-8-11h7v7h-7zM6-11h7v7H6zM20-11h7v7h-7zM34-11h7v7h-7z"
			/>
			<path className="fill-sun" d="M-16 2l-26 26h16L20 4z" />
			<path className="fill-dusk" d="M-20 10h36q8 4 0 9h-36z" />
			<ellipse className="fill-foam opacity-60" cx="21" cy="14" rx="3" ry="21" />
		</g>
	);
}
