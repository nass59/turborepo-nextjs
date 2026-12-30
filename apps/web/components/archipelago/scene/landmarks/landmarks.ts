import type { IslandSlug } from "@/lib/islands";
import { brisaCay } from "./brisa-cay";
import { cocorane } from "./cocorane";
import { islaPerdida } from "./isla-perdida";
import { maravelle } from "./maravelle";
import { montalba } from "./montalba";
import type { Build } from "./parts";
import { soleya } from "./soleya";

/** The objects only one Island has, from its middle. */
export const LANDMARKS: Record<IslandSlug, Build> = {
	maravelle,
	soleya,
	montalba,
	"brisa-cay": brisaCay,
	cocorane,
	"isla-perdida": islaPerdida,
};
