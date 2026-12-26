import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { listExperimentLinks } from "@/lib/experiments";
import { pagesOf } from "@/lib/navigation";

/** `/`, `/experiments`, `/factory` and every page of every Experiment. O(Experiments × Steps); a few hundred URLs. */
export default function sitemap(): MetadataRoute.Sitemap {
	const pages = listExperimentLinks().flatMap((e) =>
		pagesOf(e).map((path) => ({ url: `${siteConfig.url}${path}`, lastModified: e.published })),
	);

	return [
		{ url: siteConfig.url },
		{ url: `${siteConfig.url}/experiments` },
		{ url: `${siteConfig.url}/factory` },
		...pages,
	];
}
