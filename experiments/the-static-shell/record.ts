import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import type { Trace } from "@workspace/trace";

// Builds the Demo, serves it with `next start`, and times one real request as it streams.
// Usage: node record.ts [output file], defaults to reference-trace.json.
const out = process.argv[2] ?? "reference-trace.json";
const port = 3210;
const url = `http://localhost:${port}/`;
const next = createRequire(import.meta.url).resolve("next/dist/bin/next");

const round = (ms: number) => Math.round(ms * 10) / 10;

/** Visible text of the element with this id, once it's in the HTML received so far. */
const textOf = (html: string, id: string) =>
	html
		.match(new RegExp(`id="${id}"[^>]*>(.*?)</`, "s"))?.[1]
		?.replace(/<!-- -->/g, "")
		.trim();

async function measure(): Promise<Trace> {
	const start = performance.now();
	const events: Trace["events"] = [{ type: "request-start", t: 0, data: {} }];
	const res = await fetch(url, { headers: { "accept-encoding": "identity" } });
	if (!res.ok || !res.body) throw new Error(`Demo returned ${res.status}`);
	const decoder = new TextDecoder();
	let html = "";
	let bytes = 0;
	const marks = [
		{
			type: "shell-received",
			marker: 'id="shell"',
			read: () => ({ product: textOf(html, "shell"), fallback: textOf(html, "fallback") }),
		},
		{ type: "hole-received", marker: 'id="hole"', read: () => ({ stock: textOf(html, "hole") }) },
	];
	const reader = res.body.getReader();
	for (;;) {
		const { done, value: chunk } = await reader.read();
		if (done) break;
		const t = round(performance.now() - start);
		bytes += chunk.length;
		html += decoder.decode(chunk, { stream: true });
		for (const mark of marks) {
			if (html.includes(mark.marker) && !events.some((e) => e.type === mark.type)) {
				events.push({ type: mark.type, t, data: { bytes, ...mark.read() } });
			}
		}
	}
	events.push({ type: "response-end", t: round(performance.now() - start), data: { bytes } });
	return { events };
}

async function waitForServer(server: ChildProcess) {
	for (let i = 0; i < 100; i++) {
		if (server.exitCode !== null) throw new Error("next start exited");
		const ok = await fetch(url).then(
			() => true,
			() => false,
		);
		if (ok) return;
		await new Promise((r) => setTimeout(r, 200));
	}
	throw new Error("next start did not answer");
}

execFileSync(process.execPath, [next, "build"], { stdio: "inherit" });
const server = spawn(process.execPath, [next, "start", "-p", String(port)], { stdio: "ignore" });
try {
	await waitForServer(server);
	await measure(); // warm-up: the first request pays one-off startup costs
	const trace = await measure();
	writeFileSync(out, `${JSON.stringify(trace, null, "\t")}\n`);
	console.log(`Wrote ${out}:`, trace.events.map((e) => `${e.type} ${e.t}ms`).join(", "));
} finally {
	server.kill();
}
