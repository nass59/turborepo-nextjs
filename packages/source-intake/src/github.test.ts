import { describe, expect, it } from "vite-plus/test";
import { gitHubIssues } from "./github.ts";

function pageOf(count: number) {
	return Array.from({ length: count }, (_, index) => ({ body: `https://a.dev/${index}` }));
}

describe("gitHubIssues", () => {
	it("reads every page of issues until a short page", async () => {
		const pages = [pageOf(100), pageOf(3)];
		const requested: string[] = [];
		const github = gitHubIssues("o/r", "token", async (url) => {
			requested.push(url);

			return pages[requested.length - 1];
		});

		const bodies = await github.listIssueBodies();

		expect(bodies).toHaveLength(103);
		expect(requested[1]).toBe(
			"https://api.github.com/repos/o/r/issues?state=all&per_page=100&page=2",
		);
	});

	it("reads an issue without a body as empty", async () => {
		const github = gitHubIssues("o/r", "token", async () => [{ body: null }]);

		expect(await github.listIssueBodies()).toEqual([""]);
	});

	it("posts the issue and returns its page", async () => {
		const sent: RequestInit[] = [];
		const github = gitHubIssues("o/r", "token", async (_url, init) => {
			sent.push(init ?? {});

			return { html_url: "https://github.com/o/r/issues/7" };
		});

		const url = await github.createIssue({
			title: "New Source: A",
			body: "https://a.dev",
			labels: ["needs-triage"],
		});

		expect(url).toBe("https://github.com/o/r/issues/7");
		expect(sent[0]?.method).toBe("POST");
	});
});
