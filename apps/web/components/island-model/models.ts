import type { ReactNode } from "react";
import type { IslandSlug } from "@/lib/islands";
import { brisaCay } from "./brisa-cay";
import { cocorane } from "./cocorane";
import { islaPerdida } from "./isla-perdida";
import { maravelle } from "./maravelle";
import { montalba } from "./montalba";
import { soleya } from "./soleya";

/** Each Island's land, for its file. */
export const MODELS: Record<IslandSlug, ReactNode> = {
	maravelle,
	soleya,
	montalba,
	"brisa-cay": brisaCay,
	cocorane,
	"isla-perdida": islaPerdida,
};
