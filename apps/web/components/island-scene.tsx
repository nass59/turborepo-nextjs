import type { ReactNode } from "react";
import type { IslandSlug } from "@/lib/islands";

/** What stands above the water, drawn in 400 × 200 with the sea from y = 150. */
const LAND: Record<IslandSlug, ReactNode> = {
	maravelle: (
		<>
			<path className="fill-land" d="M40 150 Q130 60 210 88 T370 150Z" />
			<path className="fill-sand" d="M110 150V126h22v24zM166 150v-32h22v32zM222 150v-26h22v26z" />
			<path className="fill-roof" d="M138 150v-36h22v36zM194 150v-28h22v28zM250 150v-20h22v20z" />
		</>
	),
	soleya: (
		<>
			<path className="fill-sand" d="M15 150 Q200 118 385 150Z" />
			<path className="fill-land" d="M80 141 Q200 104 320 141 Q200 128 80 141Z" />
		</>
	),
	montalba: (
		<>
			<path
				className="fill-land"
				d="M50 150 Q135 130 172 48 Q186 58 200 52 T228 48 Q265 130 350 150Z"
			/>
			<path className="fill-roof" d="M172 48 Q186 58 200 52 T228 48 L223 38 Q200 46 177 38Z" />
			<path className="fill-foam" d="M212 92h7l5 58h-15z" />
		</>
	),
	"brisa-cay": (
		<>
			<path className="fill-sand" d="M120 150 Q200 120 280 150Z" />
			<path className="fill-land" d="M160 141 Q200 116 240 141Z" />
			<path className="fill-foam" d="M212 134l4-62h12l4 62z" />
			<path className="fill-roof" d="M213 72l9-14 9 14zM215 90h14l1 14h-16z" />
		</>
	),
	cocorane: (
		<>
			<path className="fill-land" d="M25 150 Q85 62 145 150ZM255 150 Q315 70 375 150Z" />
			<path className="fill-leaf" d="M105 150 Q200 34 295 150Z" />
		</>
	),
	"isla-perdida": (
		<>
			<path className="fill-sand" d="M150 150 Q200 124 250 150Z" />
			<path className="fill-land" d="M170 144 Q200 104 230 144Z" />
			<ellipse
				className="fill-none stroke-sand"
				cx="200"
				cy="166"
				rx="130"
				ry="14"
				strokeDasharray="14 10"
				strokeWidth="4"
			/>
		</>
	),
};

/** A drawing of an Island, seen from the sea. Decorative: the text beside it says the same. */
export function IslandScene({ island }: { island: IslandSlug }) {
	return (
		<svg aria-hidden className="block w-full rounded-panel bg-sky" viewBox="0 0 400 200">
			<path className="fill-sea" d="M0 150h400v50H0z" />
			{LAND[island]}
		</svg>
	);
}
