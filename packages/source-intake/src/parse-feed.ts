import { XMLParser } from "fast-xml-parser";
import { z } from "zod";

export type FeedItem = {
	title: string;
	url: string;
	publishedAt: Date;
};

// An element with attributes (Atom's `<title type="html">`) parses to an object holding its text.
const text = z.union([
	z.string(),
	z.object({ "#text": z.string() }).transform((node) => node["#text"]),
]);

const date = z
	.string()
	.transform((value) => new Date(value))
	.refine((value) => !Number.isNaN(value.getTime()), "is not a date");

const rss = z.object({
	rss: z.object({
		channel: z.object({
			item: z.array(z.object({ title: text, link: z.string(), pubDate: date })).default([]),
		}),
	}),
});

const atomLink = z.object({ "@_href": z.string(), "@_rel": z.string().optional() });

const atom = z.object({
	feed: z.object({
		entry: z
			.array(
				z.object({
					title: text,
					link: z.array(atomLink).min(1),
					published: date.optional(),
					updated: date,
				}),
			)
			.default([]),
	}),
});

const listPaths = new Set(["rss.channel.item", "feed.entry", "feed.entry.link"]);

const parser = new XMLParser({
	ignoreAttributes: false,
	parseTagValue: false,
	trimValues: true,
	// Lists that hold one element must still parse as lists.
	isArray: (_name, path) => listPaths.has(String(path)),
});

/** Reads an RSS 2.0 or Atom feed. Throws when the XML is neither, so a changed feed fails loudly. */
export function parseFeed(xml: string): FeedItem[] {
	const document: unknown = parser.parse(xml);
	const asRss = rss.safeParse(document);

	if (asRss.success) {
		return asRss.data.rss.channel.item.map((item) => ({
			title: item.title,
			url: item.link,
			publishedAt: item.pubDate,
		}));
	}

	const asAtom = atom.parse(document);

	return asAtom.feed.entry.map((entry) => ({
		title: entry.title,
		url: alternateHref(entry.link),
		publishedAt: entry.published ?? entry.updated,
	}));
}

// Atom's page link is the one with rel="alternate", or no rel at all.
function alternateHref(links: z.infer<typeof atomLink>[]): string {
	const alternate = links.find(
		(link) => link["@_rel"] === undefined || link["@_rel"] === "alternate",
	);

	// `min(1)` in the schema guarantees a first link.
	return (alternate ?? links[0]!)["@_href"];
}
