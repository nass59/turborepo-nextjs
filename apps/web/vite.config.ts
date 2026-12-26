import { defineConfig } from "vite-plus";

export default defineConfig({
	// tsconfig keeps JSX for Next.js to compile; Vitest compiles it itself.
	oxc: { jsx: { runtime: "automatic" } },
	resolve: { alias: { "@": import.meta.dirname } },
	test: { globalSetup: "./tests/global-setup.ts", testTimeout: 30_000, hookTimeout: 60_000 },
});
