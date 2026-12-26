import { siteConfig } from "@/config/site";
import { buildFeed } from "@/lib/feed";
import { listExperimentLinks } from "@/lib/experiments";

// Reads only the build-time registry, so Next.js prerenders it like a static page.
export function GET() {
	return new Response(buildFeed(siteConfig, listExperimentLinks()), {
		headers: { "content-type": "application/rss+xml; charset=utf-8" },
	});
}
