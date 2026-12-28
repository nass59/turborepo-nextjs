import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { createRequire } from "node:module";
import { connect } from "node:net";
import { join } from "node:path";
import { chromium, type Page } from "playwright";
import { chromiumArgs } from "./chromium.ts";

type App = {
	/** The folder of the Next.js app. */
	app: string;
	/** A port no other Experiment records on. */
	port: number;
};

/** With `log: "pipe"`, `server.stdout` is what the server logs. */
type Served = App & { log?: "ignore" | "pipe" };

/** Runs the Next.js version the app itself installs, not one of this package. */
const nextBin = (app: string) =>
	createRequire(join(app, "package.json")).resolve("next/dist/bin/next");

export function buildApp(app: string) {
	execFileSync(process.execPath, [nextBin(app), "build"], { cwd: app, stdio: "inherit" });
}

/** Whether a program holds the port, even one too busy to answer a request. */
async function portInUse(port: number) {
	const socket = connect(port, "localhost");

	try {
		await once(socket, "connect");

		return true;
	} catch {
		return false; // nothing accepted the connection
	} finally {
		socket.destroy();
	}
}

async function waitForServer(server: ChildProcess, port: number) {
	for (let i = 0; i < 100; i++) {
		if (server.exitCode !== null) {
			throw new Error("next start exited");
		}

		// Any answer will do, even a 404: the server is listening.
		// Bounded, so a server that never answers can't stall the loop.
		const answered = await fetch(`http://localhost:${port}/`, {
			signal: AbortSignal.timeout(1000),
		}).then(
			() => true,
			() => false,
		);

		if (answered) {
			return;
		}

		await new Promise((r) => setTimeout(r, 200));
	}

	throw new Error("next start did not answer");
}

/** Serves an app already built while `use` runs, then stops it, even if `use` fails. */
export async function withServer<T>(
	{ app, port, log = "ignore" }: Served,
	use: (server: ChildProcess) => Promise<T>,
): Promise<T> {
	// Another server here, such as one left by a stopped `record`, would be measured in place of this build.
	if (await portInUse(port)) {
		throw new Error(`Port ${port} is already in use: stop what runs there, then record again`);
	}

	const server = spawn(process.execPath, [nextBin(app), "start", "-p", String(port)], {
		cwd: app,
		stdio: ["ignore", log, log === "pipe" ? "inherit" : "ignore"],
	});

	try {
		await waitForServer(server, port);

		return await use(server);
	} finally {
		server.kill();
	}
}

/** Builds the app, serves it, and gives `use` a page of a new browser, open on the app. Both stop after. */
export async function withPage<T>({ app, port }: App, use: (page: Page) => Promise<T>): Promise<T> {
	buildApp(app);

	return withServer({ app, port }, async () => {
		const browser = await chromium.launch({ args: chromiumArgs });

		try {
			const page = await browser.newPage();
			await page.goto(`http://localhost:${port}/`, { waitUntil: "networkidle" });

			return await use(page);
		} finally {
			await browser.close();
		}
	});
}
