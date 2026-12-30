import type { IslandSlug } from "@/lib/islands";

/** What the page points at inside the file. */
export const DRAWING = "drawing";

export const drawingFile = (island: IslandSlug) => `${island}.svg`;

/**
 * Turns the classes of a drawing into attributes. A file can't see the page's stylesheet, but it does get its
 * variables, so `var(--sand)` in the file is still the sand of the page: of its Island, by day or by night.
 */
export const paintWithVariables = (markup: string) =>
	markup.replace(/ class="([^"]*)"/g, (_, classes: string) =>
		classes
			.split(" ")
			.map((name) => {
				const [, kind, value] = /^(fill|stroke|opacity)-([a-z]+|\d+)$/.exec(name) ?? [];

				if (!kind || !value) {
					throw new Error(
						`a drawing can't use the class "${name}": only fill-, stroke- and opacity-`,
					);
				}

				if (kind === "opacity") {
					return ` opacity="${Number(value) / 100}"`;
				}

				return ` ${kind}="${value === "none" ? value : `var(--${value})`}"`;
			})
			.join(""),
	);
