import { existsSync, readdirSync, rmSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

// Claude Code's macOS sandbox blocks the service Chrome's processes find each other with, so there Chrome runs in one
// process, which only Playwright's headless shell can do.
const sandboxed = process.platform === "darwin" && Boolean(process.env.SANDBOX_RUNTIME);
export const sandboxArgs = sandboxed ? ["--single-process", "--no-zygote"] : [];

/** The newest headless shell Playwright installed, in the sandbox only. */
export function sandboxChrome() {
  const root = join(homedir(), "Library/Caches/ms-playwright");
  if (!sandboxed || !existsSync(root)) return undefined;
  const shells = readdirSync(root).filter((dir) => dir.startsWith("chromium_headless_shell-")).sort().reverse();
  const paths = shells.flatMap((dir) => ["arm64", "x64"].map((arch) => join(root, dir, `chrome-headless-shell-mac-${arch}`, "chrome-headless-shell")));
  return paths.find((path) => existsSync(path));
}

export async function chromePort(chrome, profile) {
  try {
    return await new Promise((done, fail) => {
      let text = "";
      const clean = () => {
        clearTimeout(timer);
        chrome.stderr.off("data", data);
        chrome.off("error", error);
        chrome.off("exit", exited);
      };
      const error = (cause) => {
        clean();
        fail(cause);
      };
      const exited = (code, signal) => error(new Error(`Chrome exited before startup: ${code ?? signal}`));
      const data = (chunk) => {
        text += chunk;
        const match = text.match(/DevTools listening on ws:\/\/[^:]+:(\d+)\//);
        if (match) {
          clean();
          done(Number(match[1]));
        }
      };
      const timer = setTimeout(() => error(new Error("Chrome did not start")), 20000);
      chrome.stderr.on("data", data);
      chrome.on("error", error);
      chrome.on("exit", exited);
    });
  } catch (error) {
    chrome.kill("SIGKILL");
    rmSync(profile, { recursive: true, force: true });
    throw error;
  }
}
