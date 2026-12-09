import { defineConfig } from "vite-plus";

const ignorePatterns = [
	"**/.next/**",
	"**/dist/**",
	"**/.turbo/**",
	"**/.vscode/**",
	"**/.source/**",
	"**/storybook-static/**",
	"packages/design-system/src/components/magicui/**",
	"packages/design-system/src/components/ui/**",
	"packages/design-system/src/hooks/**",
	"packages/design-system/src/lib/**",
	"**/generated/prisma/**",
	"pnpm-lock.yaml",
	"**/*.md",
	".claude/skills/anatomy/**",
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
