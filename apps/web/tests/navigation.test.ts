import { describe, expect, it } from "vite-plus/test";
import { listExperimentLinks } from "@/lib/experiments";
import { filterByTags, listTags, sortExperiments } from "@/lib/navigation";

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

	it("offers each Tag in use as a filter, once", () => {
		const tags = listTags(links);
		expect(tags).toEqual([...new Set(links.flatMap((e) => e.tags))].sort());
	});

	it("sorts by Shipped, newest first and ties by title, or by title", () => {
		const experiments = [
			{ title: "B", shipped: { date: "2025-10-21" } },
			{ title: "C", shipped: { date: "2026-12-02" } },
			{ title: "A", shipped: { date: "2025-10-21" } },
		];
		const titles = (by: "shipped" | "title") =>
			sortExperiments(experiments, by).map((e) => e.title);
		expect(titles("shipped")).toEqual(["C", "A", "B"]);
		expect(titles("title")).toEqual(["A", "B", "C"]);
		expect(experiments.map((e) => e.title)).toEqual(["B", "C", "A"]);
	});
});
