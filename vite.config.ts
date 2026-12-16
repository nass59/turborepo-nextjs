import { defineConfig } from "vite-plus";

const ignorePatterns = [
	"**/.next/**",
	"**/dist/**",
	"**/.turbo/**",
	"**/.vscode/**",
	"**/.source/**",
	"**/storybook-static/**",
	"packages/design-system/src/components/ui/**",
	"packages/design-system/src/lib/**",
	"pnpm-lock.yaml",
	"**/*.md",
	".claude/skills/experiment-visualization/**",
	// Installed third-party skills (skills-lock.json): kept byte for byte as published.
	".agents/skills/**",
	".claude/skills/design-taste-frontend/**",
];

export default defineConfig({
	lint: {
		ignorePatterns,
		jsPlugins: ["./packages/lint-rules/src/blank-lines.ts"],
		rules: {
			// Code reads like a book: every block has braces, and statements get room to breathe.
			curly: ["error", "all"],
			"readable/blank-lines": "error",
		},
	},
	fmt: { ignorePatterns, useTabs: true },
});
