import { describe, expect, it } from "vite-plus/test";
import { memoryCounter, quotaKey, withFallback } from "@/lib/run-quota";

const from = (ip: string) =>
	new Request("http://localhost/", { headers: { "x-forwarded-for": ip } });
const day = new Date("2026-12-09T10:00:00Z");

describe("run quota", () => {
	it("counts one key per Experiment, visitor and UTC day", () => {
		const key = quotaKey("token-by-token", from("203.0.113.1, 10.0.0.1"), day);

		expect(key).toMatch(/^run:token-by-token:2026-12-09:[0-9a-f]{16}$/);
		expect(quotaKey("token-by-token", from("203.0.113.1"), day)).toBe(key);
		expect(quotaKey("token-by-token", from("198.51.100.2"), day)).not.toBe(key);
		expect(quotaKey("the-static-shell", from("203.0.113.1"), day)).not.toBe(key);
	});

	it("never keeps the visitor's IP address in the key", () => {
		expect(quotaKey("token-by-token", from("203.0.113.1"), day)).not.toContain("203.0.113.1");
	});

	it("keeps counting in memory when the store fails", async () => {
		const down = async () => {
			throw new Error("store unreachable");
		};

		const count = withFallback(down, memoryCounter());

		await count("k");

		expect(await count("k")).toBe(2);
	});
});
