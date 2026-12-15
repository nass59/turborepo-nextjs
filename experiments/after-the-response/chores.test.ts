import { describe, expect, it } from "vite-plus/test";
import { choreEvent } from "./chores.ts";

describe("choreEvent", () => {
	it("times a chore's log line from the start of the order", () => {
		const line = JSON.stringify({ chore: "email-sent", at: 1_600 });

		expect(choreEvent(line, 1_000)).toEqual({ type: "email-sent", t: 600, data: {} });
	});

	it("ignores the server's own lines and unknown chores", () => {
		expect(choreEvent("▲ Next.js 16.5.1", 0)).toBeUndefined();
		expect(choreEvent("null", 0)).toBeUndefined();
		expect(choreEvent(JSON.stringify({ chore: "coffee-made", at: 1 }), 0)).toBeUndefined();
		expect(choreEvent(JSON.stringify({ chore: "email-sent" }), 0)).toBeUndefined();
	});
});
