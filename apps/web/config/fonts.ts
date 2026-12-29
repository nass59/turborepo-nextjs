import localFont from "next/font/local";

/**
 * The site's one text font. The file is Google Fonts' own Latin variable font, kept here so a build needs no network. A
 * letter outside Latin falls back to the system font.
 */
export const bricolage = localFont({
	src: "./fonts/bricolage-grotesque-latin.woff2",
	weight: "200 800",
	variable: "--font-bricolage",
});
