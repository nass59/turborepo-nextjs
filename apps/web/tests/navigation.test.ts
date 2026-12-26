import type { Level } from "@workspace/trace";
import { describe, expect, it } from "vite-plus/test";
import { listExperimentLinks, listExperiments } from "@/lib/experiments";
import {
	filterByLevels,
	filterByTags,
	listTags,
	matchesSearch,
	nextExperiment,
	pickNew,
	sortExperiments,
	timeNeeded,
} from "@/lib/navigation";

const links = listExperimentLinks();

describe("Navigation", () => {
	it("lists every Experiment once, newest first", () => {
		expect(new Set(links.map((e) => e.slug)).size).toBe(links.length);
		const dates = links.map((e) => e.published);
		expect(dates).toEqual([...dates].sort().reverse());
	});

	it("never duplicates an Experiment that has several of the chosen Tags", () => {
		const experiments = [
			{ slug: "a", tags: ["ai", "nextjs", "vercel"] },
			{ slug: "b", tags: ["turborepo"] },
			{ slug: "c", tags: ["nextjs"] },
		];
		expect(filterByTags(experiments, ["ai", "nextjs", "vercel"]).map((e) => e.slug)).toEqual([
			"a",
			"c",
		]);
		expect(filterByTags(experiments, ["turborepo"]).map((e) => e.slug)).toEqual(["b"]);
		expect(filterByTags(experiments, [])).toEqual(experiments);
	});

	// The per-package check can be skipped by the cache, so check every link against the registry here.
	it("links every Prerequisite to an Experiment that exists", () => {
		const slugs = new Set(listExperiments().map((e) => e.slug));

		for (const { slug, experiment } of listExperiments()) {
			const first = experiment.prerequisite?.experiment;
			expect(first === undefined || (first !== slug && slugs.has(first)), slug).toBe(true);
		}
	});

	it("offers next the Experiment that builds on this one, else the next by Level", () => {
		const e = (slug: string, level: Level, date: string, experiment?: string) => ({
			slug,
			level,
			shipped: { date },
			prerequisite: experiment ? { text: "", experiment } : undefined,
		});
		const all = [
			e("adv", "Advanced", "2025-01-01", "mid"),
			e("mid", "Intermediate", "2025-06-01"),
			e("fun-new", "Fundamentals", "2025-09-01"),
			e("fun-old", "Fundamentals", "2025-01-01"),
		];
		expect(nextExperiment("mid", all)?.slug).toBe("adv");
		expect(nextExperiment("fun-old", all)?.slug).toBe("fun-new");
		expect(nextExperiment("fun-new", all)?.slug).toBe("mid");
		expect(nextExperiment("adv", all)?.slug).toBe("fun-old");
		expect(nextExperiment("mid", [e("mid", "Intermediate", "2025-06-01")])).toBeUndefined();
	});

	it("keeps the Experiments at the chosen Levels, all of them with none chosen", () => {
		const experiments = [
			{ slug: "a", level: "Fundamentals" as const },
			{ slug: "b", level: "Advanced" as const },
			{ slug: "c", level: "Intermediate" as const },
		];
		expect(filterByLevels(experiments, ["Advanced", "Fundamentals"]).map((e) => e.slug)).toEqual([
			"a",
			"b",
		]);
		expect(filterByLevels(experiments, [])).toEqual(experiments);
	});

	it("offers each Tag in use as a filter, once", () => {
		const tags = listTags(links);
		expect(tags).toEqual([...new Set(links.flatMap((e) => e.tags))].sort());
	});

	it("sorts by Shipped, newest first and ties by Topic, or by Topic", () => {
		const experiments = [
			{ topic: "B", shipped: { date: "2025-10-21" } },
			{ topic: "C", shipped: { date: "2026-12-02" } },
			{ topic: "A", shipped: { date: "2025-10-21" } },
		];
		const topics = (by: "shipped" | "topic") =>
			sortExperiments(experiments, by).map((e) => e.topic);
		expect(topics("shipped")).toEqual(["C", "A", "B"]);
		expect(topics("topic")).toEqual(["A", "B", "C"]);
		expect(experiments.map((e) => e.topic)).toEqual(["B", "C", "A"]);
	});

	it("finds an item by whole or partial words, in any order, never by loose letters", () => {
		const item = {
			label: "Why was the second build so fast?",
			keywords: ["Turborepo cache", "The 0.2 s build"],
		};
		const finds = (query: string) => matchesSearch(item, query);

		expect(finds("second BUILD")).toBe(true);
		expect(finds("cache turbo")).toBe(true);
		expect(finds("The 0.2 s build")).toBe(true);
		expect(finds("The cost")).toBe(false);
	});

	it("calls an Experiment Short up to 5 Steps, Medium above", () => {
		expect(timeNeeded(5)).toBe("Short");
		expect(timeNeeded(6)).toBe("Medium");
	});

	it("picks the New Experiments, filled up to 3 with the most recently Shipped", () => {
		const at = (topic: string, date: string) => ({ topic, shipped: { date } });
		const experiments = [
			at("Old", "2024-01-01"),
			at("A", "2026-12-02"),
			at("B", "2025-10-21"),
			at("C", "2026-10-01"),
		];
		const picked = (today: string, min?: number) =>
			pickNew(experiments, new Date(today), min).map(
				(p) => `${p.experiment.topic}${p.isNew ? "*" : ""}`,
			);
		expect(picked("2026-12-17")).toEqual(["A*", "C*", "B"]);
		expect(picked("2026-12-17", 1)).toEqual(["A*", "C*"]);
		// Three months back from 2027-01-01 is 2026-10-01: that day still counts.
		expect(picked("2027-01-01T00:00:00Z")).toEqual(["A*", "C*", "B"]);
		expect(picked("2027-01-02T00:00:00Z")).toEqual(["A*", "C", "B"]);
		// From 2027-12-31 the cutoff is 2027-09-30, not October 1: the end of a month clamps.
		const sep30 = [at("S", "2027-09-30")];
		expect(pickNew(sep30, new Date("2027-12-31T00:00:00Z"), 0)[0]?.isNew).toBe(true);
	});
});
