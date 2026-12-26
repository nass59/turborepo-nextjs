import type { Step } from "@workspace/trace";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { startRun } from "@/app/(site)/[experiment]/use-live-run";

const vocabulary = { "request-start": "Request sent", "response-end": "Response ended" };

const steps: Step[] = [
	{
		id: "sent",
		title: "Sent",
		text: "",
		anchor: "request-start",
		lines: [],
		soFar: ["request-start"],
	},
	{
		id: "ended",
		title: "Ended",
		text: "",
		anchor: "response-end",
		lines: [],
		soFar: ["response-end"],
	},
];

function serve(body: string, status = 200) {
	vi.stubGlobal("fetch", async () => new Response(body, { status }));
}

const line = (type: string, t: number) => JSON.stringify({ type, t, data: {} });

afterEach(() => {
	vi.unstubAllGlobals();
});

describe("startRun", () => {
	it("turns the streamed lines into a Trace and anchors every Step on it", async () => {
		serve(`${line("request-start", 0)}\n${line("response-end", 42)}\n`);

		const result = await startRun("demo", steps, vocabulary);

		if ("replay" in result) {
			throw new Error("expected a Trace, got a Replay");
		}

		const { trace, steps: resolved } = result;

		expect(trace.events.map((e) => e.t)).toEqual([0, 42]);
		expect(resolved.map((s) => s.at)).toEqual([0, 1]);
		expect(resolved[1]?.values).toEqual([{ type: "response-end", label: "Response ended", t: 42 }]);
	});

	it("returns a Replay, with its reason, when the endpoint sends the Replay signal", async () => {
		serve(`${JSON.stringify({ replay: "quota" })}\n`);

		const result = await startRun("demo", steps, vocabulary);

		expect(result).toEqual({ replay: "quota" });
	});

	it("tells a Replay for an unavailable Demo apart from a reached quota", async () => {
		serve(`${JSON.stringify({ replay: "unavailable" })}\n`);

		const result = await startRun("demo", steps, vocabulary);

		expect(result).toEqual({ replay: "unavailable" });
	});

	it("fails with the status when the Run endpoint refuses", async () => {
		serve("Not a Live Experiment", 404);

		await expect(startRun("demo", steps, vocabulary)).rejects.toThrow(
			"the Run endpoint returned 404",
		);
	});

	it("fails when a streamed line is not JSON", async () => {
		serve(`${line("request-start", 0)}\n{"type":`);

		await expect(startRun("demo", steps, vocabulary)).rejects.toThrow(SyntaxError);
	});

	it("fails when an event breaks the Trace contract", async () => {
		serve(`${line("request-start", 0)}\n${line("teleported", 5)}\n`);

		await expect(startRun("demo", steps, vocabulary)).rejects.toThrow(
			'"teleported" is not in the vocabulary',
		);
	});

	it("fails when a Step's anchor never happened", async () => {
		serve(`${line("request-start", 0)}\n`);

		await expect(startRun("demo", steps, vocabulary)).rejects.toThrow(
			'anchor "response-end" is not in the Trace',
		);
	});
});
