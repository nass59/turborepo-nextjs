import { describe, expect, it } from "vite-plus/test";
import { parseFeed } from "./parse-feed.ts";

const rssFeed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
	<channel>
		<title>Next.js Blog</title>
		<link>https://nextjs.org/blog</link>
		<item>
			<title><![CDATA[Next.js 16.2 & more]]></title>
			<link>https://nextjs.org/blog/next-16-2</link>
			<pubDate>Tue, 08 Dec 2026 16:00:00 GMT</pubDate>
		</item>
	</channel>
</rss>`;

const atomFeed = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
	<title>Vercel Changelog</title>
	<entry>
		<title type="html">Fluid compute &amp; Active CPU pricing</title>
		<link rel="alternate" href="https://vercel.com/changelog/fluid-compute"/>
		<id>https://vercel.com/changelog/fluid-compute</id>
		<updated>2026-12-09T10:00:00Z</updated>
	</entry>
	<entry>
		<title>Two links</title>
		<link rel="enclosure" href="https://vercel.com/image.png"/>
		<link href="https://vercel.com/changelog/two-links"/>
		<published>2026-12-01T10:00:00Z</published>
		<updated>2026-12-05T10:00:00Z</updated>
	</entry>
</feed>`;

describe("parseFeed", () => {
	it("reads the title, link and date of an RSS item", () => {
		const items = parseFeed(rssFeed);

		expect(items).toEqual([
			{
				title: "Next.js 16.2 & more",
				url: "https://nextjs.org/blog/next-16-2",
				publishedAt: new Date("2026-12-08T16:00:00Z"),
			},
		]);
	});

	it("reads Atom entries, decoding entities in the title", () => {
		const [first] = parseFeed(atomFeed);

		expect(first).toEqual({
			title: "Fluid compute & Active CPU pricing",
			url: "https://vercel.com/changelog/fluid-compute",
			publishedAt: new Date("2026-12-09T10:00:00Z"),
		});
	});

	it("takes the alternate link and the published date of an Atom entry", () => {
		const [, second] = parseFeed(atomFeed);

		expect(second?.url).toBe("https://vercel.com/changelog/two-links");
		expect(second?.publishedAt).toEqual(new Date("2026-12-01T10:00:00Z"));
	});

	it("reads a feed with no items as empty", () => {
		const items = parseFeed(`<rss version="2.0"><channel><title>Empty</title></channel></rss>`);

		expect(items).toEqual([]);
	});

	it("fails loudly on XML that is not a feed", () => {
		expect(() => parseFeed("<html><body>Not found</body></html>")).toThrow();
	});

	it("fails loudly on an item without a date", () => {
		const undated = `<rss><channel><item><title>A</title><link>https://a.dev</link></item></channel></rss>`;

		expect(() => parseFeed(undated)).toThrow();
	});
});
