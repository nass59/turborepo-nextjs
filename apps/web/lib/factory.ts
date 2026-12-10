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
};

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
	},
	{
		id: "triage",
		name: "Triage",
		kind: "station",
		job: "source-triage.yml",
		cron: "30 6 * * *",
		does: "Reads each new Source and proposes a label: worth an Experiment, needs more, or not.",
	},
	{
		id: "confirm",
		name: "Gate: confirm",
		kind: "gate",
		job: null,
		cron: null,
		on: "when you decide",
		does: "You confirm or override the proposal. Your reason teaches Triage.",
	},
	{
		id: "draft",
		name: "Draft",
		kind: "station",
		job: "experiment-draft.yml",
		cron: "0 7 * * *",
		does: "Builds the Experiment from the brief, records its Trace and opens a pull request.",
	},
	{
		id: "ci",
		name: "CI",
		kind: "station",
		job: "ci.yml",
		cron: null,
		on: "on every pull request",
		does: "Runs the lint, the types, the tests and a browser check of every Step.",
	},
	{
		id: "merge",
		name: "Gate: merge",
		kind: "gate",
		job: null,
		cron: null,
		on: "when you decide",
		does: "You try the preview and merge. Your review teaches Draft.",
	},
	{
		id: "ship",
		name: "Ship",
		kind: "station",
		job: null,
		cron: null,
		on: "on every merge",
		does: "Vercel puts the merge on the site.",
	},
	{
		id: "retest",
		name: "Retest",
		kind: "station",
		job: "retest.yml",
		cron: "0 5 * * *",
		does: "Runs every Demo again on the newest versions and merges itself when all is green.",
	},
	{
		id: "report",
		name: "Report",
		kind: "station",
		job: "factory-report.yml",
		cron: "0 8 * * 1",
		does: "Posts the queues and the flow of the week to a pinned issue.",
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
