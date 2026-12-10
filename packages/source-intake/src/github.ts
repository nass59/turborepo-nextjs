import { z } from "zod";
import type { SourceIssue } from "./new-sources.ts";

const issuePage = z.array(z.object({ body: z.string().nullable() }));

const createdIssue = z.object({ html_url: z.string() });

// 100 pages of 100 is 10,000 issues: far beyond this repo, and a hard stop if paging never ends.
const maxPages = 100;

/** The two GitHub calls the intake needs, over the REST API with the workflow's default token. */
export function gitHubIssues(repository: string, token: string, fetchJson = fetchGitHub(token)) {
	const base = `https://api.github.com/repos/${repository}/issues`;

	return {
		// Pull requests come back too; their bodies may mention a Source just as well.
		async listIssueBodies(): Promise<string[]> {
			const bodies: string[] = [];

			for (let page = 1; page <= maxPages; page++) {
				const issues = issuePage.parse(
					await fetchJson(`${base}?state=all&per_page=100&page=${page}`),
				);
				bodies.push(...issues.map((issue) => issue.body ?? ""));

				if (issues.length < 100) {
					return bodies;
				}
			}

			throw new Error(`More than ${maxPages} pages of issues; raise maxPages.`);
		},

		async createIssue(issue: SourceIssue): Promise<string> {
			const created = createdIssue.parse(
				await fetchJson(base, { method: "POST", body: JSON.stringify(issue) }),
			);

			return created.html_url;
		},
	};
}

function fetchGitHub(token: string) {
	return async (url: string, init: RequestInit = {}): Promise<unknown> => {
		const response = await fetch(url, {
			...init,
			headers: {
				accept: "application/vnd.github+json",
				authorization: `Bearer ${token}`,
				"x-github-api-version": "2022-11-28",
			},
		});

		if (!response.ok) {
			throw new Error(
				`GitHub ${init.method ?? "GET"} ${url}: ${response.status} ${await response.text()}`,
			);
		}

		return response.json();
	};
}
