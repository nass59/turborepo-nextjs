/** One stop of the Factory: a Station (a job runs it) or a Gate (the maintainer decides). */
export type Stop = {
	id: StopId;
	name: string;
	kind: "station" | "gate";
	/** The workflow file in `.github/workflows` that runs it, or null when GitHub or Vercel runs it. */
	job: string | null;
	/** The job's schedule, exactly as written in its workflow file; null when an event starts it. */
	cron: string | null;
	/** When an event starts it, in words. */
	on?: string;
	does: string;
	/** What it runs on, as a visitor would name it. */
	tools: Tool[];
	/** The model that thinks for it, or null when no AI is involved. */
	brain: string | null;
	/** The repo skills it follows, in `.claude/skills`. */
	skills: string[];
	/** The rules and context it reads before acting. */
	rules: string[];
	/** The most it may change: the Factory's guard rails. */
	may: string;
};

export type Tool =
	| "GitHub Actions"
	| "GitHub Issues"
	| "Claude Code"
	| "AI Gateway"
	| "Turborepo"
	| "Vitest"
	| "Playwright"
	| "Vercel"
	| "Next.js"
	| "Redis"
	| "You";

export type StopId =
	| "intake"
	| "triage"
	| "confirm"
	| "draft"
	| "ci"
	| "merge"
	| "ship"
	| "retest"
	| "report";

/** The line, in the order a Source travels it, then the two Stations that run beside it. */
export const STOPS: Stop[] = [
	{
		id: "intake",
		name: "Intake",
		kind: "station",
		job: "source-intake.yml",
		cron: "0 6 * * *",
		does: "Reads the official release feeds and opens one issue per new Source.",
		tools: ["GitHub Actions", "GitHub Issues"],
		brain: null,
		skills: [],
		rules: ["ADR 0014"],
		may: "Open one issue per new Source.",
	},
	{
		id: "triage",
		name: "Triage",
		kind: "station",
		job: "source-triage.yml",
		cron: "30 6 * * *",
		does: "Reads each new Source and proposes a label: worth an Experiment, needs more, or not.",
		tools: ["GitHub Actions", "Claude Code"],
		brain: "Claude Sonnet 5.5",
		skills: ["source-triage"],
		rules: ["CONTEXT.md", "triage-labels.md", "your past overrides"],
		may: "Comment its proposal; the workflow adds triage-proposed. Never touch a label or close.",
	},
	{
		id: "confirm",
		name: "Gate: confirm",
		kind: "gate",
		job: null,
		cron: null,
		on: "when you decide",
		does: "You confirm or override the proposal. Your reason teaches Triage.",
		tools: ["You", "GitHub Issues"],
		brain: null,
		skills: [],
		rules: ["ADR 0014"],
		may: "Confirm, override or close. Your reason is read by the next Triage.",
	},
	{
		id: "draft",
		name: "Draft",
		kind: "station",
		job: "experiment-draft.yml",
		cron: "0 7 * * *",
		does: "Builds the Experiment from the brief, records its Trace and opens a pull request.",
		tools: ["GitHub Actions", "Claude Code", "AI Gateway"],
		brain: "Claude Opus 5.5",
		skills: [
			"experiment-draft",
			"experiment-analogy",
			"experiment-visualization",
			"experiment-writing",
		],
		rules: ["CLAUDE.md", "code-standards.md", "CONTEXT.md", "ADR 0014–0017", "your past reviews"],
		may: "Commit, with a read-only token: a second job pushes the draft/ branch and opens the pull request. Never merge.",
	},
	{
		id: "ci",
		name: "CI",
		kind: "station",
		job: "ci.yml",
		cron: null,
		on: "on every pull request",
		does: "Runs the lint, the types, the tests and a browser check of every Step, and Claude reviews the diff (code-review.yml).",
		tools: ["GitHub Actions", "Turborepo", "Vitest", "Playwright", "Claude Code"],
		brain: null,
		skills: ["pr-review"],
		rules: ["code-standards.md"],
		may: "Pass or fail the pull request. The review fails it on a bug or security issue; nits only comment.",
	},
	{
		id: "merge",
		name: "Gate: merge",
		kind: "gate",
		job: null,
		cron: null,
		on: "when you decide",
		does: "You try the preview and merge. Your review teaches Draft.",
		tools: ["You", "Vercel"],
		brain: null,
		skills: [],
		rules: ["ADR 0014"],
		may: "Merge, or review to teach the next Draft.",
	},
	{
		id: "ship",
		name: "Ship",
		kind: "station",
		job: null,
		cron: null,
		on: "on every merge",
		does: "Vercel puts the merge on the site.",
		tools: ["Vercel", "Next.js", "Redis"],
		brain: null,
		skills: [],
		rules: [],
		may: "Deploy main. Redis keeps each visitor's daily Run quota.",
	},
	{
		id: "retest",
		name: "Retest",
		kind: "station",
		job: "retest.yml",
		cron: "0 5 * * *",
		does: "Updates the frameworks within their ranges and runs again every Experiment whose versions changed.",
		tools: ["GitHub Actions", "Playwright", "AI Gateway"],
		brain: null,
		skills: [],
		rules: ["ADR 0014"],
		may: "Merge itself once CI passes, when every check is green and it changed only versions and Reference Traces.",
	},
	{
		id: "report",
		name: "Report",
		kind: "station",
		job: "factory-report.yml",
		cron: "0 8 * * 1",
		does: "Posts the queues and the flow of the week to a pinned issue.",
		tools: ["GitHub Actions", "GitHub Issues"],
		brain: null,
		skills: [],
		rules: [],
		may: "Create or update the report issue, pin it and add the week's comment.",
	},
];

const DAYS = ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"];

/** When a Stop runs, in words: "06:30 UTC daily", "Mondays 08:00 UTC" or its event. */
export function when({ cron, on }: Pick<Stop, "cron" | "on">): string {
	if (!cron) {
		return on ?? "";
	}

	const [minute = "0", hour = "0", , , day = "*"] = cron.split(" ");
	const time = `${hour.padStart(2, "0")}:${minute.padStart(2, "0")} UTC`;

	return day === "*" ? `${time} daily` : `${DAYS[Number(day)]} ${time}`;
}

/** A Station's room number on the floor, "01" to "07" in the order STOPS lists them; Gates have none. */
export function roomNo(id: StopId): string | null {
	const i = STOPS.filter((stop) => stop.kind === "station").findIndex((stop) => stop.id === id);

	return i < 0 ? null : String(i + 1).padStart(2, "0");
}

/** An object of the Factory's library on the floor: what agents read before they act. */
export type PropId = "skills" | "rules" | "context";
export type Prop = { id: PropId; name: string; does: string; books: number };

// ponytail: fixed book counts, a picture of the shelves, not a census of the repo.
export const LIBRARY: Prop[] = [
	{
		id: "skills",
		name: "Skills",
		does: "Step-by-step instructions an agent loads for one kind of work. One binder per skill.",
		books: 6,
	},
	{
		id: "rules",
		name: "Rules",
		does: "How code is written here, by people and agents alike: CLAUDE.md and the code standards.",
		books: 8,
	},
	{
		id: "context",
		name: "Context",
		does: "The shared words in CONTEXT.md and the architecture decisions that still hold.",
		books: 0,
	},
];
