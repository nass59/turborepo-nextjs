/// <reference types="@vitest/browser/providers/playwright" />
import path from "node:path";
import { fileURLToPath } from "node:url";
import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react-swc";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

const dirname =
	typeof __dirname !== "undefined" ? __dirname : path.dirname(fileURLToPath(import.meta.url));

// On macOS, Claude Code's sandbox blocks the service Chromium's processes find each other with: there it runs in one
// process. The same as apps/web/tests/chromium.ts, because an app can't import another one.
const chromiumArgs =
	process.platform === "darwin" && process.env.SANDBOX_RUNTIME
		? ["--single-process", "--no-zygote"]
		: [];

// https://vitejs.dev/config/
export default defineConfig({
	plugins: [react(), tailwindcss(), tsconfigPaths()],
	// Found late otherwise: Vite reloads mid-run and the first cold run of the story tests fails.
	optimizeDeps: { include: ["react"] },
	test: {
		projects: [
			{
				extends: true,
				plugins: [
					// The plugin will run tests for the stories defined in your Storybook config
					// See options at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon#storybooktest
					storybookTest({
						configDir: path.join(dirname, ".storybook"),
					}),
				],
				test: {
					name: "storybook",
					browser: {
						enabled: true,
						headless: true,
						provider: "playwright",
						instances: [
							{
								browser: "chromium",
								launch: { args: chromiumArgs },
							},
						],
					},
					setupFiles: [".storybook/vitest.setup.ts"],
				},
			},
		],
	},
});
