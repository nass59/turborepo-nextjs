import { floorState } from "@workspace/factory-report";
import { describe, expect, it, vi } from "vite-plus/test";
import { fetchFloor } from "./factory-floor";

const now = new Date("2026-12-20T12:00:00Z");

const issue = (number: number, over: Record<string, unknown> = {}) => ({
	number,
	title: `New Source: Next.js 16.${number}`,
	created_at: "2026-12-20T06:00:00Z",
	state: "open",
	labels: [{ name: "needs-triage" }],
	comments: 0,
	body: null,
	...over,
});

/** A fake GitHub: each path prefix answers with its JSON; anything else is a 404. */
function github(routes: Record<string, unknown>): typeof fetch {
	return async (input) => {
		const url = String(input);
		const hit = Object.keys(routes).find((path) => url.includes(path));

		return hit === undefined
			? new Response("Not Found", { status: 404 })
			: Response.json(routes[hit]);
	};
}

const healthy = {
	"/issues?state=open": [
		issue(1, { labels: [{ name: "needs-triage" }, { name: "triage-proposed" }] }),
		issue(2, { labels: [{ name: "ready-for-agent" }], comments: 1 }),
		issue(3, { title: "Draft: Next.js 16.3", pull_request: {}, labels: [{ name: "agent-draft" }] }),
	],
	"/issues?state=all": [issue(4, { state: "closed", labels: [{ name: "wontfix" }] })],
	"/issues/2/comments": [{ body: "Confirmed.", created_at: "2026-12-20T07:00:00Z" }],
	"/workflows/ci.yml/": {
		workflow_runs: [{ created_at: "2026-12-20T09:00:00Z", conclusion: "failure" }],
	},
	"/workflows/retest.yml/": { workflow_runs: [] },
};

describe("the /factory floor loader", () => {
	it("reads what waits at each Station from GitHub", async () => {
		const floor = await fetchFloor(github(healthy), undefined, now);

		const state = floor && floorState(floor.facts, now);

		expect(floor?.fetchedAt).toBe(now.toISOString());
		expect(state).toMatchObject({
			newToday: { total: 3 },
			toConfirm: 1,
			draft: { total: 1 },
			toMerge: 1,
			ci: "red",
			retest: { lamp: "off" },
		});
	});

	it("sends the read token when one is set", async () => {
		const get = vi.fn(github(healthy));

		await fetchFloor(get, "read-only", now);

		expect(get).toHaveBeenCalledWith(
			expect.any(String),
			expect.objectContaining({
				headers: expect.objectContaining({ Authorization: "Bearer read-only" }),
			}),
		);
	});

	it("gives null when the network fails", async () => {
		const get: typeof fetch = () => Promise.reject(new TypeError("fetch failed"));

		const floor = await fetchFloor(get, undefined, now);

		expect(floor).toBeNull();
	});

	it("gives null when GitHub answers with an error status", async () => {
		const { "/workflows/ci.yml/": _, ...rateLimited } = healthy;

		const floor = await fetchFloor(github(rateLimited), undefined, now);

		expect(floor).toBeNull();
	});

	it("gives null rather than too low a count when a page is full", async () => {
		const full = {
			...healthy,
			"/issues?state=open": Array.from({ length: 100 }, (_, i) => issue(i)),
		};

		const floor = await fetchFloor(github(full), undefined, now);

		expect(floor).toBeNull();
	});
});
