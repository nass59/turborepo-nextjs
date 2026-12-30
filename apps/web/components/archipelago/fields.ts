import type { IslandSlug } from "@/lib/islands";

/** `--field` of each Island in island-colours.module.css: the map turns to it while the page opens. */
export const FIELDS: Record<IslandSlug, { day: string; night: string }> = {
	maravelle: { day: "#ff9d8a", night: "#6b2a3f" },
	soleya: { day: "#ffe6a3", night: "#5a4527" },
	montalba: { day: "#1f6b45", night: "#123f2c" },
	"brisa-cay": { day: "#a9def2", night: "#1f4c78" },
	cocorane: { day: "#6b3a20", night: "#3d2114" },
	"isla-perdida": { day: "#1a2c6b", night: "#0b1338" },
};
