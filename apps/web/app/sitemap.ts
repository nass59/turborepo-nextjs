import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { listExperimentLinks } from "@/lib/experiments";

/** `/`, `/experiments`, `/factory` and every Step of every Experiment. O(Experiments × Steps); a few hundred URLs. */
export default function sitemap(): MetadataRoute.Sitemap {
	const steps = listExperimentLinks().flatMap((e) =>
		e.steps.map((_, i) => ({
			url: `${siteConfig.url}/${e.slug}/${i + 1}`,
			lastModified: e.published,
		})),
	);

	return [
		{ url: siteConfig.url },
		{ url: `${siteConfig.url}/experiments` },
		{ url: `${siteConfig.url}/factory` },
		...steps,
	];
}
