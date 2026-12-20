import { describe, expect, it } from "vite-plus/test";
import { buildReport, type Draft, type Facts, floorState, type SourceIssue } from "./report.ts";

const now = new Date("2026-12-14T08:00:00Z");
const daysAgo = (n: number) => new Date(now.getTime() - n * 24 * 60 * 60 * 1000).toISOString();

const source = (over: Partial<SourceIssue> = {}): SourceIssue => ({
	number: 1,
	createdAt: daysAgo(3),
	open: true,
	labels: ["needs-triage"],
	comments: [],
	...over,
});
const draft = (over: Partial<Draft> = {}): Draft => ({
	createdAt: daysAgo(2),
	mergedAt: null,
	closedAt: null,
	commits: 1,
	body: "Closes #1",
	...over,
});
const proposal = (label: string) => ({
	body: `<!-- source-triage -->\n**Proposed: \`${label}\`**: why.`,
	createdAt: daysAgo(3),
});
const row = (report: string, name: string) =>
	report.split("\n").find((line) => line.startsWith(`| ${name}`));
const empty: Facts = { sources: [], drafts: [], retests: [], ci: [] };

describe("factory report", () => {
	it("counts what waits at each station now", () => {
		const facts: Facts = {
			...empty,
			sources: [
				source(),
				source({ labels: ["needs-triage", "triage-proposed"] }),
				source({ labels: ["ready-for-agent", "triage-proposed"] }),
				source({
					labels: ["ready-for-agent", "triage-proposed"],
					comments: [
						{
							body: "<!-- experiment-draft -->\n**Draft stopped**: no key.",
							createdAt: daysAgo(1),
						},
					],
				}),
			],
			drafts: [draft(), draft({ mergedAt: daysAgo(1), closedAt: daysAgo(1) })],
		};

		const report = buildReport(facts, now);

		expect(row(report, "Sources waiting for a triage proposal")).toContain("| 1 |");
		expect(row(report, "Proposals waiting for you to confirm")).toContain("| 1 |");
		expect(row(report, "Confirmed Sources waiting for a draft")).toContain("| 1 |");
		expect(row(report, "Drafts waiting for your review")).toContain("| 1 |");
		expect(row(report, "Drafts stopped by the agent")).toContain("| 1 |");
	});

	it("counts only the last 7 days in the weekly rows", () => {
		const facts: Facts = {
			...empty,
			sources: [source(), source({ createdAt: daysAgo(10) })],
			retests: [
				{ createdAt: daysAgo(1), conclusion: "success" },
				{ createdAt: daysAgo(2), conclusion: "failure" },
				{ createdAt: daysAgo(9), conclusion: "failure" },
			],
		};

		const report = buildReport(facts, now);

		expect(row(report, "Sources in")).toContain("| 1 |");
		expect(row(report, "Retests green")).toContain("1 of 2 (50%)");
	});

	it("counts a draft merged after extra commits as rework, not first pass", () => {
		const facts: Facts = {
			...empty,
			drafts: [
				draft({ mergedAt: daysAgo(1), closedAt: daysAgo(1) }),
				draft({ mergedAt: daysAgo(1), closedAt: daysAgo(1), commits: 4 }),
			],
		};

		const report = buildReport(facts, now);

		expect(row(report, "First-pass yield")).toContain("1 of 2 (50%)");
	});

	it("gives the median days from the Source issue to its merged draft", () => {
		const facts: Facts = {
			...empty,
			sources: [
				source({ number: 1, createdAt: daysAgo(6) }),
				source({ number: 2, createdAt: daysAgo(4) }),
				source({ number: 3, createdAt: daysAgo(3) }),
			],
			drafts: [1, 2, 3].map((n) =>
				draft({ body: `Closes #${n}`, mergedAt: daysAgo(1), closedAt: daysAgo(1) }),
			),
		};

		const report = buildReport(facts, now);

		expect(row(report, "Lead time")).toContain("3.0 days");
	});

	it("averages the two middle lead times when the count is even", () => {
		const facts: Facts = {
			...empty,
			sources: [
				source({ number: 1, createdAt: daysAgo(5) }),
				source({ number: 2, createdAt: daysAgo(3) }),
			],
			drafts: [1, 2].map((n) =>
				draft({ body: `Closes #${n}`, mergedAt: daysAgo(1), closedAt: daysAgo(1) }),
			),
		};

		const report = buildReport(facts, now);

		expect(row(report, "Lead time")).toContain("3.0 days");
	});

	it("counts only Retests that finished green or red", () => {
		const facts: Facts = {
			...empty,
			retests: ["success", "failure", "", "cancelled"].map((conclusion) => ({
				createdAt: daysAgo(1),
				conclusion,
			})),
		};

		const report = buildReport(facts, now);

		expect(row(report, "Retests green")).toContain("1 of 2 (50%)");
	});

	it("keeps the same week however late the run starts", () => {
		const late = new Date(now.getTime() + 5 * 60 * 60 * 1000);
		const facts: Facts = {
			...empty,
			sources: [
				source({ createdAt: daysAgo(6.9) }),
				source({ createdAt: new Date(now.getTime() + 60 * 60 * 1000).toISOString() }),
			],
		};

		const onTime = buildReport(facts, now);
		const delayed = buildReport(facts, late);

		expect(row(delayed, "Sources in")).toContain("| 1 |");
		expect(delayed).toBe(onTime);
	});

	it("counts a kept proposal only once the maintainer has confirmed it", () => {
		const facts: Facts = {
			...empty,
			sources: [
				source({ labels: ["wontfix", "triage-proposed"], comments: [proposal("wontfix")] }),
				source({
					labels: ["ready-for-human", "triage-proposed"],
					comments: [proposal("ready-for-agent")],
				}),
				source({ labels: ["needs-triage", "triage-proposed"], comments: [proposal("wontfix")] }),
			],
		};

		const report = buildReport(facts, now);

		expect(row(report, "Triage proposals you kept")).toContain("1 of 2 (50%)");
	});

	it("says none yet rather than dividing by zero", () => {
		const report = buildReport(empty, now);

		expect(row(report, "First-pass yield")).toContain("none yet");
		expect(row(report, "Lead time")).toContain("none merged yet");
	});
});

describe("floor state", () => {
	const midday = new Date("2026-12-14T12:00:00Z");

	it("shows empty queues and dark lamps when nothing happened", () => {
		const floor = floorState(empty, midday);

		expect(floor).toEqual({
			newToday: { total: 0, crates: 0, more: 0 },
			triage: { total: 0, crates: 0, more: 0 },
			toConfirm: 0,
			draft: { total: 0, crates: 0, more: 0 },
			toMerge: 0,
			ci: "off",
			retest: { lamp: "off", at: null },
		});
	});

	it("queues five crates at the door and tags the rest", () => {
		const facts: Facts = { ...empty, sources: Array.from({ length: 8 }, () => source()) };

		const floor = floorState(facts, midday);

		expect(floor.triage).toEqual({ total: 8, crates: 5, more: 3 });
	});

	it("puts on Intake's belt only the Sources opened since midnight UTC", () => {
		const facts: Facts = {
			...empty,
			sources: [
				source({ createdAt: "2026-12-14T00:00:00Z" }),
				source({ createdAt: "2026-12-14T06:01:00Z", open: false }),
				source({ createdAt: "2026-12-13T23:59:59Z" }),
			],
		};

		const floor = floorState(facts, midday);

		expect(floor.newToday.total).toBe(2);
	});

	it("lights CI red when its last finished run failed", () => {
		const facts: Facts = {
			...empty,
			ci: [
				{ createdAt: "2026-12-14T11:00:00Z", conclusion: "" },
				{ createdAt: "2026-12-14T10:00:00Z", conclusion: "cancelled" },
				{ createdAt: "2026-12-14T09:00:00Z", conclusion: "failure" },
				{ createdAt: "2026-12-13T09:00:00Z", conclusion: "success" },
			],
		};

		const floor = floorState(facts, midday);

		expect(floor.ci).toBe("red");
	});

	it("lights Retest from its newest finished run and keeps that run's time", () => {
		const facts: Facts = {
			...empty,
			retests: [
				{ createdAt: "2026-12-13T05:00:00Z", conclusion: "failure" },
				{ createdAt: "2026-12-14T05:02:00Z", conclusion: "success" },
			],
		};

		const floor = floorState(facts, midday);

		expect(floor.retest).toEqual({ lamp: "green", at: "2026-12-14T05:02:00Z" });
	});

	it("counts what waits for the maintainer: proposals to confirm and drafts to merge", () => {
		const facts: Facts = {
			...empty,
			sources: [source({ labels: ["needs-triage", "triage-proposed"] })],
			drafts: [draft(), draft({ closedAt: daysAgo(1) })],
		};

		const floor = floorState(facts, midday);

		expect(floor.toConfirm).toBe(1);
		expect(floor.toMerge).toBe(1);
	});
});
