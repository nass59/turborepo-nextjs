import localFont from "next/font/local";

/**
 * The site's text font. The file is Google Fonts' own Latin variable font, kept here so a build needs no network. A
 * letter outside Latin falls back to the system font.
 */
export const bricolage = localFont({
	src: "./fonts/bricolage-grotesque-latin.woff2",
	weight: "200 800",
	variable: "--font-bricolage",
});

/**
 * For titles only: it has one heavy weight, and no accents, quotes, `?` or `&`. Those fall back to the text font.
 * Beranda is © Genetype 2024, all rights reserved: this repo's MIT licence doesn't cover it.
 */
export const beranda = localFont({
	src: "./fonts/beranda.ttf",
	weight: "400",
	variable: "--font-beranda",
});
