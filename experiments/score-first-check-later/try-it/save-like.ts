"use server";

import { SLOW_TIMES } from "@workspace/design-system/lib/slow-time";
import { SERVER_WAIT } from "./server-wait";

/** Says yes or no to a like, after a wait, and how long it worked, in ms. It stores nothing. */
export async function saveLike(
	slower: number,
	refuse: boolean,
): Promise<{ ok: boolean; worked: number }> {
	// Anyone can send anything to a Server Action: the types above only check our own calls.
	if (!SLOW_TIMES.some((listed) => listed === slower) || typeof refuse !== "boolean") {
		throw new Error("saveLike: not one of the listed values");
	}

	const start = performance.now();
	// stands in for a database
	await new Promise((resolve) => setTimeout(resolve, SERVER_WAIT * slower));

	return { ok: !refuse, worked: performance.now() - start };
}
