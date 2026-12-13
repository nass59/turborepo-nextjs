import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vite-plus/test";
import { roomNo, STOPS, when } from "./factory";

const WORKFLOWS = join(import.meta.dirname, "../../../.github/workflows");
const SKILLS = join(import.meta.dirname, "../../../.claude/skills");
const read = (file: string) => readFileSync(join(WORKFLOWS, file), "utf8");

describe("the /factory page", () => {
	it("numbers the seven Station rooms in line order and leaves the Gates out", () => {
		expect(STOPS.map((s) => roomNo(s.id))).toEqual([
			"01",
			"02",
			null,
			"03",
			"04",
			null,
			"05",
			"06",
			"07",
		]);
	});

	it.each(STOPS.filter((s) => s.job))("names $name's real workflow and schedule", (s) => {
		const yml = read(s.job ?? "");

		if (s.cron) {
			expect(yml).toContain(`cron: "${s.cron}"`);
		} else {
			expect(yml).not.toContain("cron:");
		}
	});

	it.each(STOPS.filter((s) => s.brain))("names $name's real model", (s) => {
		const model = (s.brain ?? "").toLowerCase().replaceAll(/[ .]/g, "-");

		expect(read(s.job ?? "")).toContain(`--model ${model}`);
	});

	it.each(STOPS.flatMap((s) => s.skills))("links the %s skill, which exists", (name) => {
		expect(existsSync(join(SKILLS, name, "SKILL.md"))).toBe(true);
	});

	it("shows every scheduled workflow", () => {
		const scheduled = readdirSync(WORKFLOWS).filter((f) => read(f).includes("cron:"));
		expect(STOPS.map((s) => s.job)).toEqual(expect.arrayContaining(scheduled));
	});
});

describe("when", () => {
	it("reads a daily schedule as a UTC time", () => {
		expect(when({ cron: "30 6 * * *" })).toBe("06:30 UTC daily");
	});

	it("reads a weekly schedule with its day", () => {
		expect(when({ cron: "0 8 * * 1" })).toBe("Mondays 08:00 UTC");
	});

	it("falls back to the event that starts it", () => {
		expect(when({ cron: null, on: "on every merge" })).toBe("on every merge");
	});
});
