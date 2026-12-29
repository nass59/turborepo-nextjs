import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { ISLANDS } from "@/lib/islands";

export default function sitemap(): MetadataRoute.Sitemap {
	return [
		{ url: siteConfig.url },
		{ url: `${siteConfig.url}/ticket` },
		...ISLANDS.map(({ slug }) => ({ url: `${siteConfig.url}/islands/${slug}` })),
	];
}
