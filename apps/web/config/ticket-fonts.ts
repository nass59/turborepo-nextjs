import localFont from "next/font/local";

// B612 was drawn for the screens of a cockpit. Only a page with tickets loads it, so it is not in fonts.ts.

/** What is printed on a ticket. */
export const b612 = localFont({
	src: [
		{ path: "./fonts/b612-latin-400.woff2", weight: "400" },
		{ path: "./fonts/b612-latin-700.woff2", weight: "700" },
	],
	variable: "--font-b612",
});

/** What the machine fills in: names, times and seats. */
export const b612Mono = localFont({
	src: "./fonts/b612-mono-latin-700.woff2",
	weight: "700",
	variable: "--font-b612-mono",
});
