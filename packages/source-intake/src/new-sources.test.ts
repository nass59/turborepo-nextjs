import { describe, expect, it } from "vite-plus/test";
import { knownUrls, normalizeUrl, pickNewItems, sourceIssue } from "./new-sources.ts";

const since = new Date("2026-12-01T00:00:00Z");

function item(url: string, day: number) {
	return { title: `Post ${day}`, url, publishedAt: new Date(Date.UTC(2026, 11, day)) };
}

describe("normalizeUrl", () => {
	it("drops the fragment and the trailing slash", () => {
		expect(normalizeUrl("https://Nextjs.org/blog/next-16/#intro")).toBe(
			"https://nextjs.org/blog/next-16",
		);
	});

	it("keeps the root path", () => {
		expect(normalizeUrl("https://vercel.com/")).toBe("https://vercel.com/");
	});
});

describe("knownUrls", () => {
	it("finds links in issue bodies, in markdown or bare", () => {
		const urls = knownUrls([
			"See [the post](https://nextjs.org/blog/a/) today",
			"https://x.com/vercel/status/1\nthanks",
		]);

		expect(urls).toEqual(new Set(["https://nextjs.org/blog/a", "https://x.com/vercel/status/1"]));
	});

	it("finds nothing in empty bodies", () => {
		expect(knownUrls(["", "no link here"]).size).toBe(0);
	});
});

describe("pickNewItems", () => {
	it("skips items an issue already mentions", () => {
		const known = new Set(["https://nextjs.org/blog/a"]);

		const fresh = pickNewItems(
			[item("https://nextjs.org/blog/a/", 5), item("https://nextjs.org/blog/b", 6)],
			known,
			since,
		);

		expect(fresh.map((entry) => entry.url)).toEqual(["https://nextjs.org/blog/b"]);
	});

	it("skips items published before the window", () => {
		const fresh = pickNewItems(
			[item("https://nextjs.org/blog/old", 1), item("https://nextjs.org/blog/new", 2)],
			new Set(),
			new Date("2026-12-02T00:00:00Z"),
		);

		expect(fresh.map((entry) => entry.url)).toEqual(["https://nextjs.org/blog/new"]);
	});

	it("keeps one item when two feeds share a URL", () => {
		const fresh = pickNewItems(
			[item("https://vercel.com/blog/a", 3), item("https://vercel.com/blog/a#top", 3)],
			new Set(),
			since,
		);

		expect(fresh).toHaveLength(1);
	});

	it("orders the items oldest first", () => {
		const fresh = pickNewItems(
			[item("https://a.dev/2", 9), item("https://a.dev/1", 4)],
			new Set(),
			since,
		);

		expect(fresh.map((entry) => entry.url)).toEqual(["https://a.dev/1", "https://a.dev/2"]);
	});
});

describe("sourceIssue", () => {
	it("titles the issue after the item and labels it needs-triage", () => {
		const issue = sourceIssue(item("https://nextjs.org/blog/a", 8), "Next.js blog");

		expect(issue.title).toBe("New Source: Post 8");
		expect(issue.labels).toEqual(["needs-triage"]);
	});

	it("puts the URL, the feed and the date in the body", () => {
		const issue = sourceIssue(item("https://nextjs.org/blog/a", 8), "Next.js blog");

		expect(issue.body).toContain("https://nextjs.org/blog/a");
		expect(issue.body).toContain("Next.js blog feed, published 2026-12-08");
	});

	it("shortens a title past GitHub's 256 characters", () => {
		const long = { ...item("https://a.dev", 8), title: "x".repeat(300) };

		expect(sourceIssue(long, "Feed").title).toHaveLength(256);
	});
});
