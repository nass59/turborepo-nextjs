import type { IslandSlug } from "@/lib/islands";
import { Plane } from "./drawing";
import { DRAWING, drawingFile } from "./file";
import land from "./land.module.css";

/** The water's edge. Each layer of the slab is this shape, a little lower. */
const EDGE =
	"M30 330C20 280 90 268 140 250S250 262 320 244 470 238 520 270 590 300 572 344 480 400 400 398 300 424 210 408 40 390 30 330z";

type IslandModelProps = {
	island: IslandSlug;
	/** Our plane in the sky above it. */
	plane?: boolean;
};

/**
 * A model of an Island on its slab of sea, in front of the sun: what the map shows in 3D, as a flat drawing. Its
 * land is a file of its own, which the browser keeps from page to page. Decorative: the text beside it says the same.
 */
export function IslandModel({ island, plane = false }: IslandModelProps) {
	return (
		<svg aria-hidden className={`${land[island] ?? ""} block w-full`} viewBox="0 0 600 480">
			<circle className="fill-disc" cx="300" cy="230" r="222" />
			<path className="fill-earth" d={EDGE} transform="translate(0 44)" />
			<path className="fill-sand" d={EDGE} transform="translate(0 32)" />
			<path className="fill-depth" d={EDGE} transform="translate(0 20)" />
			<path className="fill-sea stroke-foam" d={EDGE} strokeWidth="6" />
			<use href={`/drawings/${drawingFile(island)}#${DRAWING}`} />
			{plane && <Plane scale={1.1} x={136} y={104} />}
		</svg>
	);
}
