import localFont from "next/font/local";

/**
 * The files are Google Fonts' own Latin variable fonts, kept here so a build needs no network. A letter outside Latin
 * falls back to the system font.
 */
export const splineSans = localFont({
	src: "./fonts/spline-sans-latin.woff2",
	weight: "300 700",
	variable: "--font-spline-sans",
});

/** For titles. Its width varies too. */
export const anybody = localFont({
	src: "./fonts/anybody-latin.woff2",
	weight: "100 900",
	declarations: [{ prop: "font-stretch", value: "50% 150%" }],
	variable: "--font-anybody",
});
