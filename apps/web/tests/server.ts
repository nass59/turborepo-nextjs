import { spawn } from "node:child_process";
import { rmSync } from "node:fs";
import { createRequire } from "node:module";

const next = createRequire(import.meta.url).resolve("next/dist/bin/next");

/** Every local `next start` 404s on the Vercel Analytics script; no other console error is allowed. */
export const isLocalNoise = (origin: string, url: string, text: string) =>
	url === `${origin}/_vercel/insights/script.js` && text.includes("404");

/**
 * Serves the production build with `next start` (`turbo run test` builds first).
 * Each test file passes its own port, because Vitest runs files in parallel.
 */
export async function startServer(port: number) {
	const origin = `http://localhost:${port}`;
	// Only this machine can open it: by default, Next.js listens on the whole network.
	const server = spawn(process.execPath, [next, "start", "-p", String(port), "-H", "localhost"], {
		cwd: `${import.meta.dirname}/..`,
		stdio: "ignore",
	});
	const stop = () => server.kill();
	// From the start, so a script that ends while the server is still starting leaves nothing behind.
	process.once("exit", stop);

	for (let i = 0; i < 100; i++) {
		if (server.exitCode !== null) {
			throw new Error("next start exited: run `pnpm build` first");
		}

		if (
			await fetch(origin).then(
				() => true,
				() => false,
			)
		) {
			return { origin, stop };
		}

		await new Promise((r) => setTimeout(r, 200));
	}

	stop();
	throw new Error("next start did not answer");
}

/**
 * Deletes the pages an earlier `next start` rendered and kept. Turbo restores a cached build without clearing them, so
 * the server would show the pages of another build. Call it before starting a server, never while one runs.
 */
export function forgetServedPages() {
	rmSync(`${import.meta.dirname}/../.next/server/route-cache`, { recursive: true, force: true });
}
