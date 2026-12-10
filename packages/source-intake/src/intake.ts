import type { Feed } from "./feeds.ts";
import { knownUrls, pickNewItems, sourceIssue, type SourceIssue } from "./new-sources.ts";
import { parseFeed, type FeedItem } from "./parse-feed.ts";

export type IntakeIo = {
	fetchText: (url: string) => Promise<string>;
	listIssueBodies: () => Promise<string[]>;
	createIssue: (issue: SourceIssue) => Promise<string>;
	log: (line: string) => void;
};

// Older items are left alone, so the first run does not open an issue for every post in a feed's history.
const windowInDays = 14;

const dayInMs = 24 * 60 * 60 * 1000;

/**
 * Opens one `needs-triage` issue per new item across the feeds.
 * A feed that fails is skipped so the others still run, then reported by throwing at the end.
 */
export async function runIntake(feeds: Feed[], now: Date, io: IntakeIo): Promise<string[]> {
	const { items, failures } = await readFeeds(feeds, io);
	const known = knownUrls(await io.listIssueBodies());
	const since = new Date(now.getTime() - windowInDays * dayInMs);
	const fresh = pickNewItems(items, known, since);
	const opened: string[] = [];

	for (const item of fresh) {
		const issueUrl = await io.createIssue(sourceIssue(item, item.feed));
		io.log(`Opened ${issueUrl} for ${item.url}`);
		opened.push(issueUrl);
	}

	io.log(`${opened.length} new Source issue(s) from ${items.length} feed item(s).`);

	if (failures.length) {
		throw new Error(`Could not read: ${failures.join("; ")}`);
	}

	return opened;
}

type TaggedItem = FeedItem & { feed: string };

async function readFeeds(
	feeds: Feed[],
	io: IntakeIo,
): Promise<{ items: TaggedItem[]; failures: string[] }> {
	const items: TaggedItem[] = [];
	const failures: string[] = [];

	for (const feed of feeds) {
		try {
			const parsed = parseFeed(await io.fetchText(feed.url));
			const onTopic = parsed.filter(
				(item) => (feed.topics?.test(item.title) ?? true) && !feed.skip?.test(item.title),
			);
			items.push(...onTopic.map((item) => ({ ...item, feed: feed.name })));
		} catch (error) {
			failures.push(`${feed.name} (${feed.url}): ${String(error)}`);
		}
	}

	return { items, failures };
}
