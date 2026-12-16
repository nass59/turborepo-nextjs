import { LiveUnavailable } from "@workspace/trace";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { run } from "./run.ts";

type Club = "chess" | "drama";

/**
 * The network is mocked with a small stand-in for the Demo page: the chess sheet stays stale for
 * `staleLooks` looks after a sign-up, the drama sheet changes at once and the answer shows it.
 */
function serveDemo({ staleLooks = 2, staleHasName = false, dramaStays = false } = {}) {
	const sheets: Record<Club, string[]> = { chess: ["Ada"], drama: ["Grace"] };
	const pending: string[] = [];
	let looksLeft = 0;
	const page = () =>
		`<form id="join-chess" action="" method="POST"><input type="hidden" name="$ACTION_ID_c0ffee"/></form>` +
		`<form id="join-drama" action="" method="POST"><input type="hidden" name="$ACTION_ID_d00d"/></form>` +
		(["chess", "drama"] as const)
			.map((club) => `<ol id="${club}">${sheets[club].map((n) => `<li>${n}</li>`).join("")}</ol>`)
			.join("");

	vi.stubGlobal("fetch", async (_url: URL, init: RequestInit = {}) => {
		if (init.method !== "POST") {
			if (pending.length > 0 && looksLeft-- <= 0) {
				sheets.chess.push(...pending.splice(0));
			}

			return new Response(page());
		}

		const action = new Headers(init.headers).get("next-action");
		// Safe: `run` sends every sign-up as FormData, and a different body fails the test on `get`.
		const name = String((init.body as FormData).get("_1_name"));

		if (action === "c0ffee") {
			pending.push(name);
			looksLeft = staleLooks;

			if (staleHasName) {
				sheets.chess.push(name);
			}

			return new Response('0:{"a":"$@1"}');
		}

		if (!dramaStays) {
			sheets.drama.push(name);
		}

		return new Response(page());
	});
}

async function collect() {
	const events = [];

	for await (const event of run(new URL("http://localhost:3211/"))) {
		events.push(event);
	}

	return events;
}

afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
});

describe("run", () => {
	it("reads the old chess sheet, then the new one, then the drama answer with the name on it", async () => {
		serveDemo();

		const events = await collect();
		const data = (type: string) => events.find((e) => e.type === type)?.data;
		const name = data("chess-sent")?.name;

		expect(events.map((e) => e.type)).toEqual([
			"board-read",
			"chess-sent",
			"chess-answered",
			"stale-read",
			"refreshed",
			"drama-sent",
			"drama-answered",
			"fresh-read",
		]);
		expect(data("board-read")).toMatchObject({ chess: ["Ada"], drama: ["Grace"] });
		expect(data("chess-answered")).toMatchObject({ rendered: false });
		expect(data("stale-read")).toMatchObject({ chess: ["Ada"] });
		expect(data("refreshed")).toMatchObject({ chess: ["Ada", name], looks: 2 });
		expect(data("drama-sent")?.name).toBe(name);
		expect(data("fresh-read")).toMatchObject({ drama: ["Grace", name] });
	});

	it("plays a Replay when the read right after the chess sign-up already shows it", async () => {
		serveDemo({ staleHasName: true });

		const events = collect();

		await expect(events).rejects.toThrow(LiveUnavailable);
	});

	it("plays a Replay when the new chess sheet never goes up", async () => {
		vi.useFakeTimers();
		serveDemo({ staleLooks: 1000 });

		const events = collect();
		const settled = expect(events).rejects.toThrow("never showed the new name");
		await vi.runAllTimersAsync();

		await settled;
	});

	it("plays a Replay when the drama sheet doesn't change, though the answer holds the name", async () => {
		serveDemo({ dramaStays: true });

		const events = collect();

		await expect(events).rejects.toThrow("the drama sheet didn't show the new name");
	});

	it("fails loudly when the Demo's markup no longer holds the sheets", async () => {
		vi.stubGlobal("fetch", async () => new Response("<main></main>"));

		const events = collect();

		await expect(events).rejects.toThrow("no #chess sheet");
	});
});
