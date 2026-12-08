import { defineConfig } from "vite-plus";

export default defineConfig({
	// tsconfig keeps JSX for Next.js to compile; Vitest compiles it itself.
	oxc: { jsx: { runtime: "automatic" } },
});
