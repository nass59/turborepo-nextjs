import type { ExperimentLink } from "@/lib/navigation";

type Item = Pick<ExperimentLink, "path" | "title" | "summary" | "published">;

const escape = (text: string) =>
	text.replace(
		/[<>&"']/g,
		(c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[c] ?? c,
	);

/** An RSS 2.0 feed of the given Experiments, in the order given (newest first). */
export function buildFeed(site: { name: string; description: string; url: string }, items: Item[]) {
	const entries = items.map(({ path, title, summary, published }) => {
		const link = `${site.url}${path}`;

		return `		<item>
			<title>${escape(title)}</title>
			<link>${link}</link>
			<guid isPermaLink="true">${link}</guid>
			<description>${escape(summary)}</description>
			<pubDate>${new Date(`${published}T00:00:00Z`).toUTCString()}</pubDate>
		</item>`;
	});

	return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
	<channel>
		<title>${escape(site.name)}</title>
		<link>${site.url}</link>
		<description>${escape(site.description)}</description>
		<language>en</language>
		<atom:link href="${site.url}/feed.xml" rel="self" type="application/rss+xml" />
${entries.join("\n")}
	</channel>
</rss>
`;
}
