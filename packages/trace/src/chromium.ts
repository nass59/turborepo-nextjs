/**
 * The arguments our scripts start Chromium with. On macOS, Claude Code's sandbox, which sets SANDBOX_RUNTIME, blocks the
 * service Chromium's processes find each other with, so there it runs in one process. In one process, closing a
 * context ends the browser: a script that needs a fresh context starts a fresh browser.
 */
export const chromiumArgs =
	process.platform === "darwin" && process.env.SANDBOX_RUNTIME
		? ["--single-process", "--no-zygote"]
		: [];
