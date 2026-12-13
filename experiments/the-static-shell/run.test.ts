import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { run } from "./run.ts";

// The network is mocked: the Demo's page arrives in two chunks, the shell and then the hole.
function serve(...chunks: string[]) {
	const body = new ReadableStream({
		start(controller) {
			for (const chunk of chunks) {
				controller.enqueue(new TextEncoder().encode(chunk));
			}

			controller.close();
		},
	});
	vi.stubGlobal("fetch", async () => new Response(body));
}

const SHELL = '<h1 id="shell">Mechanical keyboard, 89 €</h1><p id="fallback">Checking stock…</p>';
const HOLE = '<p id="hole">15<!-- --> left in stock</p>';

async function collect() {
	const events = [];

	for await (const event of run(new URL("http://localhost:3210/"))) {
		events.push(event);
	}

	return events;
}

afterEach(() => {
	vi.unstubAllGlobals();
});

describe("run", () => {
	it("reads the shell, the fallback and the hole as each part arrives", async () => {
		serve(SHELL, HOLE);

		const events = await collect();

		expect(events.map((e) => e.type)).toEqual([
			"request-start",
			"shell-received",
			"hole-received",
			"response-end",
		]);
		expect(events[0]?.data).toEqual({ url: "localhost:3210/" });
		expect(events[1]?.data).toMatchObject({
			product: "Mechanical keyboard, 89 €",
			fallback: "Checking stock…",
		});
		expect(events[2]?.data).toMatchObject({ stock: "15 left in stock" });
	});

	it("fails loudly when the Demo's markup no longer holds the text it reads", async () => {
		serve('<h1 id="shell"><span>Mechanical keyboard</span></h1>');

		const events = collect();

		await expect(events).rejects.toThrow("no readable #fallback");
	});
});
