import { describe, expect, it } from "vite-plus/test";
import { runIntake, type IntakeIo } from "./intake.ts";
import type { SourceIssue } from "./new-sources.ts";

const now = new Date("2026-12-10T06:00:00Z");

const feeds = [{ name: "Next.js blog", url: "https://nextjs.org/feed.xml" }];

const feedXml = `<rss><channel>
	<item><title>Next.js 16.2</title><link>https://nextjs.org/blog/next-16-2</link><pubDate>Tue, 08 Dec 2026 16:00:00 GMT</pubDate></item>
	<item><title>Next.js 15</title><link>https://nextjs.org/blog/next-15</link><pubDate>Mon, 21 Oct 2024 16:00:00 GMT</pubDate></item>
</channel></rss>`;

// A fake GitHub that remembers the issues it was asked to open, like the real one.
function fakeIo(responses: Record<string, string>): IntakeIo & { created: SourceIssue[] } {
	const created: SourceIssue[] = [];

	return {
		created,
		fetchText: async (url) => {
			const body = responses[url];

			if (body === undefined) {
				throw new Error("404 Not Found");
			}

			return body;
		},
		listIssueBodies: async () => created.map((issue) => issue.body),
		createIssue: async (issue) => {
			created.push(issue);

			return `https://github.com/o/r/issues/${created.length}`;
		},
		log: () => {},
	};
}

describe("runIntake", () => {
	it("opens one issue per new item in the window", async () => {
		const io = fakeIo({ "https://nextjs.org/feed.xml": feedXml });

		await runIntake(feeds, now, io);

		expect(io.created.map((issue) => issue.title)).toEqual(["New Source: Next.js 16.2"]);
	});

	it("opens no duplicate issues when run twice", async () => {
		const io = fakeIo({ "https://nextjs.org/feed.xml": feedXml });

		await runIntake(feeds, now, io);
		const second = await runIntake(feeds, now, io);

		expect(second).toEqual([]);
		expect(io.created).toHaveLength(1);
	});

	it("still reads the other feeds when one fails, then reports it", async () => {
		const io = fakeIo({ "https://nextjs.org/feed.xml": feedXml });
		const broken = { name: "Turborepo blog", url: "https://turborepo.dev/feed.xml" };

		const run = runIntake([broken, ...feeds], now, io);

		await expect(run).rejects.toThrow("Turborepo blog");
		expect(io.created).toHaveLength(1);
	});

	it("keeps only the items on a feed's topics, and skips the ones it says to", async () => {
		const vercel = {
			name: "Vercel changelog",
			url: "https://vercel.com/atom",
			topics: /\b(next\.?js|turborepo|ai gateway)\b/i,
			skip: /\bavailable\b.*\bon AI Gateway\b/i,
		};
		const io = fakeIo({
			[vercel.url]: `<rss><channel>
	<item><title>Turborepo 2.9</title><link>https://vercel.com/changelog/turborepo-2-9</link><pubDate>Tue, 08 Dec 2026 16:00:00 GMT</pubDate></item>
	<item><title>GLM 5.4 now available on AI Gateway</title><link>https://vercel.com/changelog/glm-5-4</link><pubDate>Tue, 08 Dec 2026 16:00:00 GMT</pubDate></item>
	<item><title>Vercel Toolbar now supports custom commands</title><link>https://vercel.com/changelog/toolbar</link><pubDate>Tue, 08 Dec 2026 16:00:00 GMT</pubDate></item>
</channel></rss>`,
		});

		await runIntake([vercel], now, io);

		expect(io.created.map((issue) => issue.title)).toEqual(["New Source: Turborepo 2.9"]);
	});
});
