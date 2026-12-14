"use server";

// The referee watches the replay, then gives the call.
export async function recordGoal(offside: boolean) {
	await new Promise((resolve) => setTimeout(resolve, 600));

	return offside ? { ok: false, call: "Offside: no goal" } : { ok: true, call: "Goal!" };
}
