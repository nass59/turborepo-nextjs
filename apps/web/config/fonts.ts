import localFont from "next/font/local";

/**
 * Centralized font configuration. The files are Google Fonts' own Latin variable fonts, kept here so a build needs no
 * network. A letter outside Latin falls back to the system font.
 */
export const splineSans = localFont({
	src: "./fonts/spline-sans-latin.woff2",
	weight: "300 700",
	variable: "--font-spline-sans",
});

export const jetbrainsMono = localFont({
	src: "./fonts/jetbrains-mono-latin.woff2",
	weight: "100 800",
	variable: "--font-jetbrains-mono",
});
