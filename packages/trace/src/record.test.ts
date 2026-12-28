import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";
import { buildApp, withPage, withServer } from "./record.ts";

// A stand-in for the `next` package: `build` writes a file, and `start` serves it.
const NEXT = `
const { readFileSync, writeFileSync } = require("node:fs");
const [command, , port] = process.argv.slice(2);

if (command === "build") {
	writeFileSync("built.html", "<h1>Built</h1>");
} else {
	const html = readFileSync("built.html");
	require("node:http").createServer((_, res) => {
		console.log("asked");
		res.setHeader("content-type", "text/html").end(html);
	}).listen(port);
}
`;

const port = 3221;
const url = `http://localhost:${port}/`;
let app: string;

/** Whether the port is free again, once the stopped server has had time to exit. */
const stopped = () => expect.poll(() => fetch(url).catch(() => "stopped")).toBe("stopped");

beforeEach(() => {
	app = mkdtempSync(join(tmpdir(), "record-"));
	const bin = join(app, "node_modules/next/dist/bin");
	mkdirSync(bin, { recursive: true });
	writeFileSync(join(bin, "next.js"), NEXT);
});

afterEach(() => rmSync(app, { recursive: true, force: true }));

describe("withServer", () => {
	it("serves the build while it is used, then stops", async () => {
		buildApp(app);

		const html = await withServer({ app, port }, async () => (await fetch(url)).text());

		expect(html).toBe("<h1>Built</h1>");
		await stopped();
	});

	it("gives what the server logs", async () => {
		buildApp(app);

		const line = await withServer({ app, port, log: "pipe" }, async (server) => {
			for await (const chunk of server.stdout ?? []) {
				return String(chunk);
			}
		});

		expect(line).toContain("asked");
	});

	it("stops the server when its use fails", async () => {
		buildApp(app);

		const use = withServer({ app, port }, () => Promise.reject(new Error("no button")));

		await expect(use).rejects.toThrow("no button");
		await stopped();
	});

	it("refuses a port already in use, even by a program that never answers", async () => {
		buildApp(app);
		const other = createServer();
		await new Promise<void>((resolve) => other.listen(port, resolve));
		let used = false;

		const use = withServer({ app, port }, async () => {
			used = true;
		});

		await expect(use).rejects.toThrow(`Port ${port} is already in use`);
		expect(used).toBe(false);
		other.close();
	});

	it("says when the server exits before it answers", async () => {
		const use = withServer({ app, port }, async () => {}); // not built, so `start` fails

		await expect(use).rejects.toThrow("next start exited");
	});
});

describe("withPage", () => {
	it("builds the app and opens it in a browser, then stops both", async () => {
		const seen = await withPage({ app, port }, async (page) => ({
			title: await page.getByRole("heading").textContent(),
			browser: page.context().browser(),
		}));

		expect(existsSync(join(app, "built.html"))).toBe(true);
		expect(seen.title).toBe("Built");
		expect(seen.browser?.isConnected()).toBe(false);
		await stopped();
	});
});
