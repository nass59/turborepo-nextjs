import type { ReactNode } from "react";
import type { IslandSlug } from "@/lib/islands";
import { Boat, Ground, Hill, House, Palm, Plane } from "./drawing";

/** The water's edge. Each layer of the slab is this shape, a little lower. */
const EDGE =
	"M30 330C20 280 90 268 140 250S250 262 320 244 470 238 520 270 590 300 572 344 480 400 400 398 300 424 210 408 40 390 30 330z";

/** Maravelle's houses on a square grid, back to front, taller towards the middle. */
const TOWN = Array.from({ length: 49 }, (_, i) => ({ column: i % 7, row: Math.floor(i / 7) }))
	.map(({ column, row }) => {
		const fromMiddle = Math.abs(column - 3) + Math.abs(row - 3);

		return {
			x: 300 + (column - row) * 21,
			y: 268 + (column + row) * 10.5,
			height: 56 - fromMiddle * 8 + ((column * 5 + row * 3) % 4) * 6,
			paint: column * 3 + row * 5 + (column % 2),
			fromMiddle,
		};
	})
	.filter(({ fromMiddle }) => fromMiddle < 5)
	.sort((a, b) => a.y - b.y);

const MODELS: Record<IslandSlug, ReactNode> = {
	maravelle: (
		<>
			<Ground width={180} x={300} y={332} />
			<Palm x={150} y={330} />
			<Palm x={452} y={326} />
			{TOWN.map(({ x, y, height, paint }) => (
				<House height={height} key={`${x},${y}`} paint={paint} x={x} y={y} />
			))}
			<Palm scale={0.9} x={216} y={378} />
			<Palm scale={0.9} x={392} y={376} />
			<Boat x={496} y={362} />
		</>
	),
	soleya: (
		<>
			<Ground width={225} x={300} y={326} />
			{[120, 176, 250, 330, 400, 462].map((x, i) => (
				<Palm key={x} scale={1.3 + (i % 3) * 0.25} x={x} y={300 + (i % 2) * 12} />
			))}
			<House height={26} paint={3} x={220} y={346} />
			<House height={26} paint={1} x={290} y={356} />
			<House height={26} paint={2} x={362} y={346} />
			<Palm scale={1.5} x={436} y={362} />
			<Palm scale={1.2} x={150} y={356} />
		</>
	),
	montalba: (
		<>
			<Ground width={215} x={300} y={330} />
			<path
				className="fill-land"
				d="M108 330C190 300 226 210 252 116q46 16 96 0C374 210 410 300 492 330Q300 420 108 330z"
			/>
			<path
				className="fill-shade"
				d="M306 124q24 0 42-8C374 210 410 300 492 330q-66 32-136 42 22-130-50-248z"
			/>
			<ellipse className="fill-earth" cx="300" cy="116" rx="48" ry="13" />
			<ellipse className="fill-coral" cx="300" cy="119" rx="34" ry="8" />
			<path className="fill-foam" d="M262 210q10-4 16 0 2 80 16 164-18 2-32-2 8-90 0-162z" />
			<Palm x={176} y={338} />
			<Palm scale={1.2} x={216} y={362} />
			<Palm x={420} y={344} />
			<House height={24} paint={2} x={346} y={376} />
			<House height={26} paint={0} x={388} y={364} />
		</>
	),
	"brisa-cay": (
		<>
			<Ground width={140} x={300} y={330} />
			<Hill height={44} width={104} x={300} y={326} />
			<path className="fill-wall" d="M302 312l8-168h32l8 168q-24 12-48 0z" />
			<path className="fill-window opacity-15" d="M328 144h14l8 168q-10 6-22 6z" />
			<path className="fill-coral" d="M308 190h36l2 34h-40zM304 258h44l2 32h-48z" />
			<path className="fill-window" d="M314 122h24v22h-24z" />
			<path className="fill-coral" d="M308 122l18-22 18 22zM304 144h44v6h-44z" />
			<House height={26} paint={3} x={232} y={344} />
			<House height={26} paint={2} x={272} y={358} />
			<Palm x={396} y={340} />
			<Boat x={478} y={350} />
			<Boat x={132} y={376} />
		</>
	),
	cocorane: (
		<>
			<Ground width={220} x={300} y={328} />
			<Hill height={130} width={110} x={200} y={312} />
			<Hill height={150} width={120} x={404} y={310} />
			<Hill height={106} width={130} x={300} y={336} />
			{[0, 1, 2, 3].flatMap((row) =>
				Array.from({ length: 4 + row * 2 }, (_, i) => (
					<ellipse
						className="fill-leaf"
						cx={300 + (i - (3 + row * 2) / 2) * 20}
						cy={262 + row * 20}
						key={`${row},${i}`}
						rx="8"
						ry="7"
					/>
				)),
			)}
			<House height={30} paint={1} x={250} y={378} />
			<House height={24} paint={2} x={300} y={388} />
			<House height={30} paint={0} x={350} y={378} />
			<Palm x={124} y={346} />
			<Palm x={474} y={346} />
		</>
	),
	"isla-perdida": (
		<>
			<ellipse
				className="fill-none stroke-mint"
				cx="300"
				cy="328"
				rx="206"
				ry="60"
				strokeDasharray="34 12"
				strokeLinecap="round"
				strokeWidth="9"
			/>
			<Ground width={92} x={300} y={324} />
			<Hill height={62} width={64} x={292} y={318} />
			<Palm scale={1.6} x={262} y={334} />
			<Palm scale={1.9} x={318} y={342} />
			<Palm scale={1.2} x={350} y={332} />
			<Boat x={424} y={344} />
		</>
	),
};

type IslandModelProps = {
	island: IslandSlug;
	/** Our plane in the sky above it. */
	plane?: boolean;
};

/** A model of an Island on its slab of sea, in front of the sun. Decorative: the text beside it says the same. */
export function IslandModel({ island, plane = false }: IslandModelProps) {
	return (
		<svg aria-hidden className="block w-full" data-island={island} viewBox="0 0 600 480">
			<circle className="fill-disc" cx="300" cy="230" r="222" />
			<path className="fill-earth" d={EDGE} transform="translate(0 44)" />
			<path className="fill-sand" d={EDGE} transform="translate(0 32)" />
			<path className="fill-depth" d={EDGE} transform="translate(0 20)" />
			<path className="fill-sea stroke-foam" d={EDGE} strokeWidth="6" />
			{MODELS[island]}
			{plane && <Plane scale={1.1} x={136} y={104} />}
		</svg>
	);
}
