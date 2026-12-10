import type { FeedItem } from "./parse-feed.ts";

export type SourceIssue = {
	title: string;
	body: string;
	labels: string[];
};

// GitHub rejects issue titles longer than this.
const maxTitleLength = 256;

const titlePrefix = "New Source: ";

const urlPattern = /https?:\/\/[^\s<>()"'`\]]+/g;

/** The form two links share when they point at the same page: no fragment, no trailing slash. */
export function normalizeUrl(url: string): string {
	const parsed = new URL(url);
	parsed.hash = "";

	if (parsed.pathname.length > 1 && parsed.pathname.endsWith("/")) {
		parsed.pathname = parsed.pathname.slice(0, -1);
	}

	return parsed.href;
}

/**
 * Every link already mentioned in an issue, so an item opened before (by this job or by hand) is skipped.
 * O(total body length); n is every issue in the repo, a few thousand at most.
 */
export function knownUrls(issueBodies: string[]): Set<string> {
	const urls = new Set<string>();

	for (const body of issueBodies) {
		for (const match of body.matchAll(urlPattern)) {
			if (URL.canParse(match[0])) {
				urls.add(normalizeUrl(match[0]));
			}
		}
	}

	return urls;
}

/**
 * The items published since `since` that no issue mentions yet, oldest first, each URL once.
 * O(n log n) in feed items for the sort; n is a few hundred across the three feeds.
 */
export function pickNewItems<Item extends FeedItem>(
	items: Item[],
	known: Set<string>,
	since: Date,
): Item[] {
	const seen = new Set(known);
	const fresh: Item[] = [];

	for (const item of items) {
		const url = normalizeUrl(item.url);

		if (item.publishedAt < since || seen.has(url)) {
			continue;
		}

		seen.add(url);
		fresh.push({ ...item, url });
	}

	return fresh.sort((a, b) => a.publishedAt.getTime() - b.publishedAt.getTime());
}

/** The `needs-triage` issue that proposes one feed item as a Source. */
export function sourceIssue(item: FeedItem, feedName: string): SourceIssue {
	const title = `${titlePrefix}${item.title}`;

	return {
		title: title.length > maxTitleLength ? `${title.slice(0, maxTitleLength - 1)}…` : title,
		body: [
			`${item.url}`,
			"",
			`Found in the ${feedName} feed, published ${item.publishedAt.toISOString().slice(0, 10)}.`,
			"",
			"Opened by the daily Source intake. Triage it: does it deserve an Experiment, or a new Source on an existing one?",
		].join("\n"),
		labels: ["needs-triage"],
	};
}
