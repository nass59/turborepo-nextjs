import { SLOW_TIMES } from "@workspace/design-system/lib/slow-time";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { saveLike } from "./save-like";
import { SERVER_WAIT } from "./server-wait";

describe("saveLike", () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it.each(SLOW_TIMES)("answers after its wait, %i times slower", async (slower) => {
		const answered = vi.fn();
		void saveLike(slower, false).then(answered);

		await vi.advanceTimersByTimeAsync(SERVER_WAIT * slower - 1);
		expect(answered).not.toHaveBeenCalled();
		await vi.advanceTimersByTimeAsync(1);

		expect(answered).toHaveBeenCalledExactlyOnceWith({ ok: true, worked: SERVER_WAIT * slower });
	});

	it("says no when asked to refuse, and still how long it worked", async () => {
		const answer = saveLike(1, true);
		await vi.advanceTimersByTimeAsync(SERVER_WAIT);

		expect(await answer).toEqual({ ok: false, worked: SERVER_WAIT });
	});

	// What a visitor could send by hand: TypeScript isn't there to stop them.
	it.each([
		[2, false],
		[1000, false],
		[-1, false],
		["1", false],
		[Number.NaN, false],
		[undefined, false],
		[1, "false"],
		[1, 1],
		[1, undefined],
	])("rejects %j with %j at once", async (slower, refuse) => {
		await expect(saveLike(slower as number, refuse as boolean)).rejects.toThrow("listed values");
		expect(vi.getTimerCount()).toBe(0);
	});
});
