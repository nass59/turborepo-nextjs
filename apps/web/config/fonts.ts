import { JetBrains_Mono, Spline_Sans } from "next/font/google";

/**
 * Centralized font configuration.
 */
export const splineSans = Spline_Sans({
	variable: "--font-spline-sans",
	subsets: ["latin"],
});

export const jetbrainsMono = JetBrains_Mono({
	variable: "--font-jetbrains-mono",
	subsets: ["latin"],
});
