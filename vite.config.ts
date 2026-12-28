import { defineConfig } from "vite-plus";
import {
	exactly,
	FREE_VALUES,
	OLD_LOOK,
	oldLookProblems,
} from "./packages/lint-rules/src/old-look.ts";

const problems = oldLookProblems(import.meta.dirname);

if (problems.length > 0) {
	throw new Error(`packages/lint-rules/src/old-look.ts:\n${problems.join("\n")}`);
}

// The Hands-on look (ADR 0020), explained in docs/agents/design-rules.md.
const NO_RAW_COLOURS = { "shadcn/no-raw-colors": "error" } as const;
const DESIGN_RULES = {
	"design/no-theme-variant": "error",
	"design/closed-scale": "error",
	"design/purpose-colours": "error",
	"shadcn/no-arbitrary-values": "error",
	"shadcn/no-inline-styles": "error",
	"shadcn/no-unknown-classes": "error",
	"shadcn/require-static-classes": "error",
} as const;

/** The same rules, turned off. */
const off = (rules: Record<string, "error">) =>
	Object.fromEntries(Object.keys(rules).map((name) => [name, "off" as const]));

const ignorePatterns = [
	"**/.next/**",
	"**/dist/**",
	"**/.turbo/**",
	"**/.vscode/**",
	"**/.source/**",
	"**/storybook-static/**",
	"packages/design-system/src/components/ui/**",
	"packages/design-system/src/lib/utils.ts",
	"pnpm-lock.yaml",
	"**/*.md",
	".claude/skills/experiment-visualization/**",
	// Installed third-party skills (skills-lock.json): kept byte for byte as published.
	".agents/skills/**",
];

export default defineConfig({
	lint: {
		ignorePatterns,
		jsPlugins: [
			"./packages/lint-rules/src/blank-lines.ts",
			"./packages/lint-rules/src/design.ts",
			"@shadcn/lint",
		],
		rules: {
			// Code reads like a book: every block has braces, and statements get room to breathe.
			curly: ["error", "all"],
			"readable/blank-lines": "error",
			...NO_RAW_COLOURS,
			...DESIGN_RULES,
		},
		overrides: [
			{ files: OLD_LOOK.map(exactly), rules: off(DESIGN_RULES) },
			{
				files: FREE_VALUES.map(({ files }) => exactly(files)),
				rules: off({ ...NO_RAW_COLOURS, ...DESIGN_RULES }),
			},
		],
	},
	fmt: { ignorePatterns, useTabs: true },
});
