import { describe, expect, it } from "vite-plus/test";
import { untrackedSkills } from "../scripts/skill-paths";

describe("untrackedSkills", () => {
	it("accepts a skill with tracked files", () => {
		const text = "Run `.claude/skills/verify`, then `.claude/skills/draw/scripts/capture.mjs`.";
		const tracked = [".claude/skills/verify/SKILL.md", ".claude/skills/draw/SKILL.md"];

		expect(untrackedSkills(text, tracked)).toEqual([]);
	});

	it("returns a skill with no tracked file", () => {
		const text = "Run `.claude/skills/verify`, then `.claude/skills/not-there`.";
		const tracked = [".claude/skills/verify/SKILL.md"];

		expect(untrackedSkills(text, tracked)).toEqual([".claude/skills/not-there"]);
	});

	it("returns a skill named twice only once", () => {
		const text = "Run `.claude/skills/not-there`.\nRead `.claude/skills/not-there/SKILL.md`.";

		expect(untrackedSkills(text, [])).toEqual([".claude/skills/not-there"]);
	});

	it("accepts a skill that is a tracked symbolic link", () => {
		expect(untrackedSkills("(`.claude/skills/ui-sdk`)", [".claude/skills/ui-sdk"])).toEqual([]);
	});

	it("does not take a longer name for the skill", () => {
		const tracked = [".claude/skills/verify-more/SKILL.md"];

		expect(untrackedSkills("Run `.claude/skills/verify`.", tracked)).toEqual([
			".claude/skills/verify",
		]);
	});
});
