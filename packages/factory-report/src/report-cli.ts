import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { z } from "zod";
import { buildReport, heading, marker } from "./report.ts";

// Run by .github/workflows/factory-report.yml with GH_TOKEN set; reads and writes through `gh`.
// `--print` shows the report without writing to GitHub.
const gh = (args: string[]) => execFileSync("gh", args, { encoding: "utf8" });
// A malformed date would quietly drop out of every count: fail instead.
const date = z.iso.datetime();
const read = <T extends z.ZodType>(schema: T, args: string[]): z.infer<T> =>
	schema.parse(JSON.parse(gh(args)));

const sources = read(
	z.array(
		z.object({
			number: z.number(),
			title: z.string(),
			createdAt: date,
			state: z.string(),
			labels: z.array(z.object({ name: z.string() })),
			comments: z.array(z.object({ body: z.string(), createdAt: date })),
		}),
	),
	[
		"issue",
		"list",
		"--state=all",
		"--search=New Source in:title",
		"--limit=1000",
		"--json=number,title,createdAt,state,labels,comments",
	],
);
// The newest 100 drafts: at most one a day, so over three months, and the report reads one week.
// GraphQL asks only for the commit count: `gh pr list --json commits` fetches every commit's authors.
const repo = gh(["repo", "view", "--json=nameWithOwner", "--jq=.nameWithOwner"]).trim();
const drafts = read(
	z.array(
		z.object({
			createdAt: date,
			mergedAt: date.nullable(),
			closedAt: date.nullable(),
			commits: z.object({ totalCount: z.number() }),
			body: z.string(),
		}),
	),
	[
		"api",
		"graphql",
		"--jq=.data.search.nodes",
		`--raw-field=q=repo:${repo} is:pr label:agent-draft sort:created-desc`,
		"--raw-field=query=query($q: String!) { search(query: $q, type: ISSUE, first: 100) { nodes { ... on PullRequest { createdAt mergedAt closedAt body commits { totalCount } } } } }",
	],
);
const runs = z.array(z.object({ createdAt: date, conclusion: z.string() }));
const retests = read(runs, [
	"run",
	"list",
	"--workflow=retest.yml",
	"--limit=100",
	"--json=createdAt,conclusion",
]);
// A few, not one: the newest may still run or be cancelled, and the lamp needs one that finished.
const ci = read(runs, [
	"run",
	"list",
	"--workflow=ci.yml",
	"--branch=main",
	"--limit=20",
	"--json=createdAt,conclusion",
]);

const now = new Date();
const report = buildReport(
	{
		sources: sources
			.filter((s) => s.title.startsWith("New Source:"))
			.map((s) => ({
				number: s.number,
				createdAt: s.createdAt,
				open: s.state === "OPEN",
				labels: s.labels.map((l) => l.name),
				comments: s.comments,
			})),
		drafts: drafts.map((d) => ({ ...d, commits: d.commits.totalCount })),
		retests,
		ci,
	},
	now,
);

if (process.argv.includes("--print")) {
	console.log(report);
	process.exit(0);
}

const file = join(tmpdir(), "factory-report.md");
writeFileSync(file, report);

// One pinned issue holds the latest report; a comment per week keeps the history.
// Closed by hand or by a stray "Closes", it is still the one: reopen it rather than start another.
const existing = read(
	z.array(z.object({ number: z.number(), body: z.string(), state: z.string() })),
	["issue", "list", "--label=factory-report", "--state=all", "--json=number,body,state"],
);
const issue = existing.find((i) => i.body.startsWith(marker));
const target = issue
	? String(issue.number)
	: gh([
			"issue",
			"create",
			"--title=Software factory report",
			"--label=factory-report",
			`--body-file=${file}`,
		]).trim();

// A rerun in the same week refreshes the numbers but adds no second comment.
const postedThisWeek = issue?.body.includes(heading(now)) ?? false;

if (issue?.state === "CLOSED") {
	gh(["issue", "reopen", target]);
}

if (issue) {
	gh(["issue", "edit", target, `--body-file=${file}`]);
} else {
	pin(target);
}

if (!postedThisWeek) {
	gh(["issue", "comment", target, `--body-file=${file}`]);
}

console.log(`Report posted on ${target}`);

// Pinning may need more than the workflow token's rights: the report still works unpinned.
function pin(issue: string) {
	try {
		gh(["issue", "pin", issue]);
	} catch (error) {
		console.warn(`Could not pin ${issue}, pin it by hand: ${String(error)}`);
	}
}
