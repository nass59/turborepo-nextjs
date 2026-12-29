import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

/**
 * The skills a text names, as `.claude/skills/<name>`, that have no tracked file. A tracked link counts as one.
 * O(skills × tracked files): about ten skills and fifty files; look names up in a Set if that grows to thousands.
 */
export function untrackedSkills(text: string, tracked: string[]): string[] {
	const named = new Set(text.match(/\.claude\/skills\/[\w-]+/g));

	return [...named].filter(
		(skill) => !tracked.some((path) => path === skill || path.startsWith(`${skill}/`)),
	);
}

// Run by `pnpm lint`, from the root: a global gitignore can hide a skill that exists only on this disk.
if (process.argv[1] === import.meta.filename) {
	const tracked = execFileSync("git", ["ls-files", ".claude/skills"], { encoding: "utf8" });
	const missing = untrackedSkills(readFileSync("CLAUDE.md", "utf8"), tracked.split("\n"));

	for (const path of missing) {
		console.error(`CLAUDE.md names ${path}, which git doesn't track: git add -f ${path}`);
	}

	if (missing.length > 0) {
		process.exit(1);
	}
}
