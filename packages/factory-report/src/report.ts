/** A comment on a Source issue. */
export type Comment = { body: string; createdAt: string };

/** An issue opened for a Source ("New Source: …"), by the intake or by hand. */
export type SourceIssue = {
	number: number;
	createdAt: string;
	open: boolean;
	labels: string[];
	comments: Comment[];
};

/** A pull request opened by the Experiment draft agent (label `agent-draft`). */
export type Draft = {
	createdAt: string;
	mergedAt: string | null;
	closedAt: string | null;
	commits: number;
	body: string;
};

/** One run of the Retest workflow. */
export type RetestRun = { createdAt: string; conclusion: string };

export type Facts = { sources: SourceIssue[]; drafts: Draft[]; retests: RetestRun[] };

export const marker = "<!-- factory-report -->";

const week = 7 * 24 * 60 * 60 * 1000;
const day = 24 * 60 * 60 * 1000;
const triageLabels = ["ready-for-agent", "ready-for-human", "wontfix", "needs-info"];

/**
 * The weekly report of the software factory, as Markdown: what waits at each station now,
 * what moved in the 7 days before `now`, and how often the maintainer keeps the triage proposal.
 * O(n) in issues, pull requests and runs; n is a few hundred at most.
 */
export function buildReport(facts: Facts, now: Date): string {
	const since = now.getTime() - week;
	const inWeek = (iso: string | null) => iso !== null && Date.parse(iso) > since;

	const queues = queueSizes(facts);
	const merged = facts.drafts.filter((d) => inWeek(d.mergedAt));
	const closedUnmerged = facts.drafts.filter((d) => d.mergedAt === null && inWeek(d.closedAt));
	const stops = facts.sources
		.flatMap((s) => s.comments)
		.filter((c) => isDraftComment(c) && c.body.includes("Draft stopped") && inWeek(c.createdAt));
	const retests = facts.retests.filter((r) => inWeek(r.createdAt));
	const agreement = triageAgreement(facts.sources);

	const rows: [string, string][] = [
		["**Queues now**", ""],
		["Sources waiting for a triage proposal", `${queues.untriaged}`],
		["Proposals waiting for you to confirm", `${queues.proposed}`],
		["Confirmed Sources waiting for a draft", `${queues.toDraft}`],
		["Drafts waiting for your review", `${queues.openDrafts}`],
		["**Last 7 days**", ""],
		["Sources in", `${facts.sources.filter((s) => inWeek(s.createdAt)).length}`],
		["Drafts opened", `${facts.drafts.filter((d) => inWeek(d.createdAt)).length}`],
		["Drafts merged", `${merged.length}`],
		["Drafts closed without merging", `${closedUnmerged.length}`],
		["Drafts stopped by the agent", `${stops.length}`],
		[
			"First-pass yield (merged with no commit after the agent's)",
			ratio(merged.filter((d) => d.commits <= 1).length, merged.length),
		],
		["Lead time, Source opened to draft merged (median)", leadTime(merged, facts.sources)],
		[
			"Retests green",
			ratio(retests.filter((r) => r.conclusion === "success").length, retests.length),
		],
		["**All time**", ""],
		["Triage proposals you kept", ratio(agreement.kept, agreement.confirmed)],
	];

	return [
		marker,
		`## Software factory, week to ${now.toISOString().slice(0, 10)}`,
		"",
		"| | |",
		"|---|---|",
		...rows.map(([name, value]) => `| ${name} | ${value} |`),
		"",
		"Updated every Monday by `.github/workflows/factory-report.yml`. Each week's report is also kept as a comment below, so the trend reads from top to bottom.",
	].join("\n");
}

function queueSizes(facts: Facts) {
	const open = facts.sources.filter((s) => s.open);
	const has = (s: SourceIssue, label: string) => s.labels.includes(label);

	return {
		untriaged: open.filter((s) => has(s, "needs-triage") && !has(s, "triage-proposed")).length,
		proposed: open.filter((s) => has(s, "needs-triage") && has(s, "triage-proposed")).length,
		toDraft: open.filter((s) => has(s, "ready-for-agent") && !lastIsDraftComment(s)).length,
		openDrafts: facts.drafts.filter((d) => d.closedAt === null).length,
	};
}

/** Kept: the triage label the maintainer set is the one the agent proposed. */
function triageAgreement(sources: SourceIssue[]) {
	let confirmed = 0;
	let kept = 0;

	for (const source of sources) {
		const proposal = source.comments
			.map((c) => /<!-- source-triage -->\s*\*\*Proposed: `([\w-]+)`/.exec(c.body)?.[1])
			.filter((label) => label !== undefined)
			.at(-1);
		const final = triageLabels.find((label) => source.labels.includes(label));

		if (!proposal || !final || source.labels.includes("needs-triage")) {
			continue;
		}

		confirmed++;

		if (proposal === final) {
			kept++;
		}
	}

	return { confirmed, kept };
}

function leadTime(merged: Draft[], sources: SourceIssue[]): string {
	const opened = new Map(sources.map((s) => [s.number, Date.parse(s.createdAt)]));
	const days: number[] = [];

	for (const draft of merged) {
		const issue = Number(/Closes #(\d+)/i.exec(draft.body)?.[1]);
		const start = opened.get(issue);

		if (start !== undefined && draft.mergedAt !== null) {
			days.push((Date.parse(draft.mergedAt) - start) / day);
		}
	}

	if (days.length === 0) {
		return "none merged yet";
	}

	days.sort((a, b) => a - b);

	return `${(days[Math.floor((days.length - 1) / 2)] ?? 0).toFixed(1)} days`;
}

function ratio(part: number, whole: number): string {
	if (whole === 0) {
		return "none yet";
	}

	return `${part} of ${whole} (${Math.round((part / whole) * 100)}%)`;
}

function isDraftComment(comment: Comment): boolean {
	return comment.body.startsWith("<!-- experiment-draft -->");
}

function lastIsDraftComment(source: SourceIssue): boolean {
	const last = source.comments.at(-1);

	return last !== undefined && isDraftComment(last);
}
