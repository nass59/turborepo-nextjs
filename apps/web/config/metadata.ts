import type { Metadata, Viewport } from "next";
import { siteConfig } from "@/config/site";

const { name, description, url, author } = siteConfig;

/** The metadata of every page. A page that sets `openGraph` or `alternates` replaces the whole object. */
export const baseMetadata: Metadata = {
	metadataBase: new URL(url),
	title: { default: name, template: `%s | ${name}` },
	description,
	applicationName: name,
	authors: [{ name: author }],
	openGraph: { type: "website", locale: "en_US", siteName: name, title: name, description },
	twitter: { card: "summary", creator: author },
	icons: { icon: "/favicon/favicon.ico", apple: "/favicon/apple-touch-icon.png" },
	manifest: "/site.webmanifest",
};

/** The browser's own bars take the page's colour: `--page` in the design system's purpose.css. */
export const baseViewport: Viewport = {
	themeColor: [
		{ media: "(prefers-color-scheme: light)", color: "#fff8e7" },
		{ media: "(prefers-color-scheme: dark)", color: "#101d4d" },
	],
	colorScheme: "dark light",
};
