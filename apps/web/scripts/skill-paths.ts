/** The skills a text names, as `.claude/skills/<name>`, that have no tracked file. A tracked link counts as one. */
export function untrackedSkills(text: string, tracked: string[]): string[] {
	const named = new Set(text.match(/\.claude\/skills\/[\w-]+/g));

	return [...named].filter(
		(skill) => !tracked.some((path) => path === skill || path.startsWith(`${skill}/`)),
	);
}
