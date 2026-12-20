import type { Facts, Run, SourceIssue } from "@workspace/factory-report";
import { cacheLife } from "next/cache";
import { z } from "zod";
import { siteConfig } from "@/config/site";

/** The factory's facts as GitHub gave them, and when: the page says how old its numbers are. */
export type Floor = { facts: Facts; fetchedAt: string };

/**
 * The live floor for /factory, read on the server and cached for hours. A failure is cached for
 * minutes only, so a short GitHub outage neither sticks for hours nor shows invented numbers.
 */
export async function loadFloor(): Promise<Floor | null> {
	"use cache";

	const floor = await fetchFloor(fetch, process.env.GITHUB_READ_TOKEN, new Date());

	if (!floor) {
		cacheLife("minutes");

		return null;
	}

	cacheLife("hours");

	return floor;
}

const date = z.iso.datetime();
const issues = z.array(
	z.object({
		number: z.number(),
		title: z.string(),
		created_at: date,
		state: z.enum(["open", "closed"]),
		labels: z.array(z.object({ name: z.string() })),
		comments: z.number(),
		body: z.string().nullable(),
		pull_request: z.object({}).optional(),
	}),
);
const comments = z.array(z.object({ body: z.string().nullable(), created_at: date }));
const runs = z.object({
	workflow_runs: z.array(z.object({ created_at: date, conclusion: z.string().nullable() })),
});

// The REST API's page size: a full page means there may be more than it shows.
const PAGE = 100;

/**
 * The facts the floor reads, through the public REST API: open Sources and today's, open drafts, and
 * the recent CI and Retest runs. The weekly rows need the full history, which only the CLI reads.
 * Any failure, a network error, a non-2xx status or an unexpected shape, gives null.
 * Five requests, plus one per confirmed Source with comments: well inside 60 an hour without a token.
 */
export async function fetchFloor(
	get: typeof fetch,
	token: string | undefined,
	now: Date,
): Promise<Floor | null> {
	const read = async <T extends z.ZodType>(schema: T, path: string): Promise<z.infer<T>> => {
		const headers: Record<string, string> = { Accept: "application/vnd.github+json" };

		if (token) {
			headers.Authorization = `Bearer ${token}`;
		}

		const res = await get(`${siteConfig.links.api_github}${path}`, { headers });

		if (!res.ok) {
			throw new Error(`GitHub answered ${res.status} to ${path}`);
		}

		return schema.parse(await res.json());
	};

	const page = async (path: string) => {
		const items = await read(issues, path);

		// ponytail: one page; follow the Link header if the repo ever has 100 open issues and pull requests.
		if (items.length >= PAGE) {
			throw new Error(`${path} filled a page: its counts would be too low`);
		}

		return items;
	};

	try {
		const midnight = new Date(new Date(now).setUTCHours(0, 0, 0, 0)).toISOString();
		const [open, today, ci, retests] = await Promise.all([
			page(`/issues?state=open&per_page=${PAGE}`),
			page(`/issues?state=all&since=${midnight}&per_page=${PAGE}`),
			read(runs, `/actions/workflows/ci.yml/runs?branch=main&status=completed&per_page=20`),
			read(runs, `/actions/workflows/retest.yml/runs?status=completed&per_page=20`),
		]);
		// O(n) in open and today's issues, n < 100 each: a Map keeps one copy of an issue in both lists.
		const byNumber = new Map([...today, ...open].map((issue) => [issue.number, issue]));
		const items = [...byNumber.values()];
		const sources = items.filter((i) => !i.pull_request && i.title.startsWith("New Source:"));
		const drafts = items.filter(
			(i) => i.pull_request && i.state === "open" && i.labels.some((l) => l.name === "agent-draft"),
		);

		const facts: Facts = {
			sources: await Promise.all(
				sources.map(async (s): Promise<SourceIssue> => {
					const labels = s.labels.map((l) => l.name);
					// Only a confirmed Source's last comment counts, for the Draft queue: skip the others' requests.
					const thread =
						s.state === "open" && labels.includes("ready-for-agent") && s.comments > 0
							? await read(comments, `/issues/${s.number}/comments?per_page=${PAGE}`)
							: [];

					return {
						number: s.number,
						createdAt: s.created_at,
						open: s.state === "open",
						labels,
						comments: thread.map((c) => ({ body: c.body ?? "", createdAt: c.created_at })),
					};
				}),
			),
			// commits: 0, as the floor reads only open drafts and only merged ones count commits.
			drafts: drafts.map((d) => ({
				createdAt: d.created_at,
				mergedAt: null,
				closedAt: null,
				commits: 0,
				body: d.body ?? "",
			})),
			ci: toRuns(ci.workflow_runs),
			retests: toRuns(retests.workflow_runs),
		};

		return { facts, fetchedAt: now.toISOString() };
	} catch (error) {
		console.warn(`/factory shows no live counts: ${String(error)}`);

		return null;
	}
}

function toRuns(list: { created_at: string; conclusion: string | null }[]): Run[] {
	return list.map((r) => ({ createdAt: r.created_at, conclusion: r.conclusion ?? "" }));
}
