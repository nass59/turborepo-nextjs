import { describe, expect, it } from "vite-plus/test";
import { siteConfig } from "@/config/site";
import { listExperiments } from "@/lib/experiments";
import { buildFeed } from "@/lib/feed";

describe("RSS feed", () => {
	it("lists every Experiment, newest first, linking to its Step 1", () => {
		const experiments = listExperiments();
		const xml = buildFeed(siteConfig, experiments);
		const links = [...xml.matchAll(/<item>\s*<title>[^<]*<\/title>\s*<link>([^<]+)<\/link>/g)].map(
			(m) => m[1],
		);
		expect(links).toEqual(experiments.map((e) => `${siteConfig.url}/${e.slug}/1`));
	});

	it("escapes text and dates each item from its published day", () => {
		const xml = buildFeed(siteConfig, [
			{
				slug: "x",
				experiment: { title: "A & <B>", summary: 'Say "hi"', published: "2026-12-05" },
			},
		]);
		expect(xml).toContain("<title>A &amp; &lt;B&gt;</title>");
		expect(xml).toContain("<description>Say &quot;hi&quot;</description>");
		expect(xml).toContain("<pubDate>Sat, 05 Dec 2026 00:00:00 GMT</pubDate>");
	});
});
