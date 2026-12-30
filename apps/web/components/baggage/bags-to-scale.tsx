import { type Bag, BAGS } from "@/lib/baggage";

/** Where the floor is. One unit of the drawing is half a centimetre. */
const FLOOR = 440;
const UNITS = 2;

const [CABIN, SUITCASE, LONG] = BAGS;

type Box = { x: number; width: number; height: number };

const box = ({ size }: Bag, x: number): Box => ({
	x,
	width: size.width * UNITS,
	height: size.height * UNITS,
});

/** The three bags side by side, drawn to the sizes of the rules. Decorative: the page gives the same sizes as text. */
export function BagsToScale() {
	return (
		<svg aria-hidden className="block w-full" viewBox="0 0 600 480">
			<circle className="fill-disc" cx="300" cy="230" r="222" />
			<ellipse className="fill-depth opacity-20" cx="300" cy={FLOOR} rx="270" ry="18" />
			<Backpack {...box(CABIN, 70)} />
			<Suitcase {...box(SUITCASE, 200)} />
			<Surfboard {...box(LONG, 385)} />
			<Height at={52} cm={CABIN.size.height} />
			<Height at={182} cm={SUITCASE.size.height} />
			<Height at={520} cm={LONG.size.height} />
		</svg>
	);
}

/** A ruler as tall as a bag, with its height in centimetres. */
function Height({ at, cm }: { at: number; cm: number }) {
	const top = FLOOR - cm * UNITS;

	return (
		<g className="stroke-on-field" strokeWidth="3">
			<path
				className="fill-none"
				d={`M${at - 6} ${top}h12M${at} ${top}V${FLOOR}M${at - 6} ${FLOOR}h12`}
			/>
			<text
				className="fill-on-field stroke-none font-bold text-xl"
				textAnchor="middle"
				x={at}
				y={top - 12}
			>
				{cm} cm
			</text>
		</g>
	);
}

function Backpack({ x, width, height }: Box) {
	const handle = 11;
	const top = FLOOR - height + handle;
	const middle = x + width / 2;

	return (
		<g>
			<path
				className="fill-none stroke-depth"
				d={`M${middle - 9} ${top + 4}q0-12 9-12t9 12`}
				strokeWidth="5"
			/>
			<rect className="fill-sun" height={height - handle} rx="16" width={width} x={x} y={top} />
			<path
				className="fill-coral"
				d={`M${x} ${top + 30}v-14q0-16 16-16h${width - 32}q16 0 16 16v14z`}
			/>
			<rect className="fill-wall" height="26" rx="5" width={width - 20} x={x + 10} y={FLOOR - 36} />
			<path
				className="fill-none stroke-depth"
				d={`M${middle} ${top + 24}v14`}
				strokeLinecap="round"
				strokeWidth="5"
			/>
		</g>
	);
}

function Suitcase({ x, width, height }: Box) {
	const wheels = 8;
	const handle = 16;
	const top = FLOOR - height + handle;
	const body = height - handle - wheels;

	return (
		<g>
			<path
				className="fill-none stroke-depth"
				d={`M${x + 32} ${top}v${3 - handle}h${width - 64}v${handle - 3}`}
				strokeWidth="6"
			/>
			<circle className="fill-depth" cx={x + 18} cy={FLOOR - 7} r="7" />
			<circle className="fill-depth" cx={x + width - 18} cy={FLOOR - 7} r="7" />
			<rect className="fill-coral" height={body} rx="10" width={width} x={x} y={top} />
			<path
				className="fill-none stroke-wall opacity-60"
				d={`M${x + 18} ${top + 12}v${body - 24}M${x + width - 18} ${top + 12}v${body - 24}`}
				strokeWidth="4"
			/>
			{/* Stickers from the Islands. */}
			<circle className="fill-sun" cx={x + 42} cy={top + 36} r="13" />
			<path className="fill-mint" d={`M${x + 50} ${top + 84}l14-24 14 24z`} />
			<rect className="fill-wall" height="16" width="28" x={x + 28} y={top + 96} />
		</g>
	);
}

function Surfboard({ x, width, height }: Box) {
	const top = FLOOR - height;
	const middle = x + width / 2;
	const outline = `M${middle} ${top}C${x + width * 1.12} ${top + height * 0.3} ${x + width * 1.12} ${top + height * 0.75} ${middle + 16} ${FLOOR}h-32C${x - width * 0.12} ${top + height * 0.75} ${x - width * 0.12} ${top + height * 0.3} ${middle} ${top}z`;

	return (
		<g>
			<path className="fill-wall" d={outline} />
			<path
				className="fill-coral"
				d={`M${x + 4} ${top + height * 0.42}h${width - 8}l3 34H${x + 1}z`}
			/>
			<path
				className="fill-sun"
				d={`M${x + 1} ${top + height * 0.42 + 46}h${width - 2}v16H${x + 1}z`}
			/>
			<path className="stroke-dusk" d={`M${middle} ${top + 12}V${FLOOR}`} strokeWidth="2" />
		</g>
	);
}
