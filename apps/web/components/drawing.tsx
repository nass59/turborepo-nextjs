// The pieces every Island's model is built from. A piece stands on the ground at x, y.
type At = { x: number; y: number };

const PAINTS = ["fill-wall", "fill-coral", "fill-sun", "fill-mint"] as const;

type HouseProps = At & { size?: number; height: number; paint?: number };

/** A house seen from a corner: two walls and a flat roof. `size` is half its width. */
export function House({ x, y, size = 18, height, paint = 0 }: HouseProps) {
	const half = size / 2;
	const floors = Array.from({ length: Math.floor(height / 16) }, (_, i) => 6 + i * 16);

	return (
		<g transform={`translate(${x} ${y})`}>
			<path className={PAINTS[paint % 4]} d={`M0 0v${-height}l${-size} ${-half}v${height}z`} />
			<path className={PAINTS[paint % 4]} d={`M0 0v${-height}l${size} ${-half}v${height}z`} />
			<path className="fill-window opacity-15" d={`M0 0v${-height}l${size} ${-half}v${height}z`} />
			<path
				className="fill-wall"
				d={`M0 ${-height}l${-size} ${-half}l${size} ${-half}l${size} ${half}z`}
			/>
			{floors.map((up) => (
				<g className="fill-window" key={up}>
					<path d={`M-5 ${-up - 2.5}v-7l-4-2v7zM-12 ${-up - 6}v-7l-4-2v7z`} />
					<path d={`M5 ${-up - 2.5}v-7l4-2v7zM12 ${-up - 6}v-7l4-2v7z`} />
				</g>
			))}
		</g>
	);
}

export function Palm({ x, y, scale = 1 }: At & { scale?: number }) {
	return (
		<g transform={`translate(${x} ${y}) scale(${scale})`}>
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

/** A round hill, lit from the left. `width` is half of it. */
export function Hill({ x, y, width, height }: At & { width: number; height: number }) {
	const low = width * 0.28;

	return (
		<g transform={`translate(${x} ${y})`}>
			<path
				className="fill-land"
				d={`M${-width} 0C${-width * 0.6} ${-height * 1.3} ${width * 0.6} ${-height * 1.3} ${width} 0Q0 ${low * 2} ${-width} 0z`}
			/>
			<path
				className="fill-shade"
				d={`M${width * 0.05} ${-height * 0.975}C${width * 0.5} ${-height * 0.9} ${width * 0.8} ${-height * 0.4} ${width} 0Q${width * 0.6} ${low * 0.8} ${width * 0.2} ${low * 0.96}Q${width * 0.45} ${-height * 0.4} ${width * 0.05} ${-height * 0.975}z`}
			/>
		</g>
	);
}

export function Boat({ x, y }: At) {
	return (
		<g transform={`translate(${x} ${y})`}>
			<path className="fill-foam" d="M2-6v-40l24 36zM-2-8v-30l-16 28z" />
			<path className="fill-coral" d="M-24-5h52l-9 12h-34z" />
		</g>
	);
}

/** Flat ground, seen at the same angle as everything else. */
export function Ground({ x, y, width }: At & { width: number }) {
	return (
		<>
			<ellipse className="fill-foam" cx={x} cy={y + 3} rx={width + 9} ry={width * 0.36 + 6} />
			<ellipse className="fill-earth" cx={x} cy={y + 5} rx={width} ry={width * 0.36} />
			<ellipse className="fill-sand" cx={x} cy={y} rx={width} ry={width * 0.36} />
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
