"use server";

// The referee watches the replay, then gives the call.
export async function recordGoal(offside: boolean) {
	await new Promise((resolve) => setTimeout(resolve, 600)); // stands in for a server-side check

	return offside ? { ok: false, call: "Offside: no goal" } : { ok: true, call: "Goal!" };
}
