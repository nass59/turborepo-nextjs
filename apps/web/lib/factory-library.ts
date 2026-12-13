import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** One entry of a Prop's card: a skill, a rule, a term or an ADR. */
type Item = { label: string; detail?: string; href?: string };

/** The Factory's library, drawn as objects on the floor: skills, rules, context and the clock. */
export type Prop = { id: PropId; name: string; does: string; items: Item[] };
export type PropId = "skills" | "rules" | "context";

/** A skill's name and the first sentence of its description, from its SKILL.md front matter. */
export function parseSkill(md: string): { name: string; summary: string } | null {
	const name = md.match(/^name:\s*(.+)$/m)?.[1]?.trim();
	const description = md.match(/^description:\s*(.+)$/m)?.[1]?.trim() ?? "";

	return name ? { name, summary: firstSentence(description) } : null;
}

/** An ADR's number, title and whether it still holds (not superseded). */
export function parseAdr(md: string): { title: string; current: boolean } | null {
	const title = md.match(/^# (\d{4}: .+)$/m)?.[1];
	const status = md.match(/^\*\*Status:\*\*\s*(.+)$/m)?.[1] ?? "";

	return title ? { title, current: !/superseded/i.test(status) } : null;
}

/** The terms a CONTEXT.md defines: every line that is only a bold term and a colon. */
export const parseTerms = (md: string): string[] =>
	[...md.matchAll(/^\*\*(.+)\*\*:$/gm)].flatMap((m) => (m[1] ? [m[1]] : []));

/** The second-level headings of a Markdown file. */
export const parseHeadings = (md: string): string[] =>
	[...md.matchAll(/^## (.+)$/gm)].flatMap((m) => (m[1] ? [m[1].trim()] : []));

const firstSentence = (text: string) => text.match(/^.+?[.:](\s|$)/)?.[0].trim() ?? text;

/** Reads the library from the repo at build time. `root` is the repo root, `blob` its GitHub file URL prefix. */
export function readLibrary(root: string, blob: string): Prop[] {
	const read = (...path: string[]) => readFileSync(join(root, ...path), "utf8");
	const skillsDir = join(root, ".claude/skills");
	// Only the repo's own skills: a symlink is one installed on this machine, absent from the deploy,
	// and a stray file (.DS_Store) has no SKILL.md.
	const skills = readdirSync(skillsDir, { withFileTypes: true })
		.filter((d) => d.isDirectory() && existsSync(join(skillsDir, d.name, "SKILL.md")))
		.map((d) => d.name)
		.sort()
		.flatMap((dir): Item[] => {
			const skill = parseSkill(read(".claude/skills", dir, "SKILL.md"));

			return skill
				? [
						{
							label: skill.name,
							detail: skill.summary,
							href: `${blob}/.claude/skills/${dir}/SKILL.md`,
						},
					]
				: [];
		});
	const adrs = readdirSync(join(root, "docs/adr"))
		.filter((file) => /^\d{4}-/.test(file))
		.sort()
		.flatMap((file): Item[] => {
			const adr = parseAdr(read("docs/adr", file));

			return adr?.current ? [{ label: adr.title, href: `${blob}/docs/adr/${file}` }] : [];
		});
	const terms = parseTerms(read("CONTEXT.md"));

	return [
		{
			id: "skills",
			name: "Skills",
			does: "Step-by-step instructions an agent loads for one kind of work. One binder per skill.",
			items: skills,
		},
		{
			id: "rules",
			name: "Rules",
			does: "How code is written here, by people and agents alike. Every change follows them.",
			items: [
				{
					label: "CLAUDE.md",
					detail: "which skills to use, and where things live",
					href: `${blob}/CLAUDE.md`,
				},
				...parseHeadings(read("docs/agents/code-standards.md")).map((heading) => ({
					label: heading,
					href: `${blob}/docs/agents/code-standards.md`,
				})),
			],
		},
		{
			id: "context",
			name: "Context",
			does: `The shared words and the decisions: ${terms.length} terms in CONTEXT.md and ${adrs.length} decisions that still hold.`,
			items: [
				{ label: "CONTEXT.md", detail: terms.join(", "), href: `${blob}/CONTEXT.md` },
				...adrs,
			],
		},
	];
}
