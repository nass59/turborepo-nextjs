// The Demo's stand-in for a database: the school office's sign-up register.
// Module-level on purpose: like a real database, it outlives every request.
const KEEP = 5; // each club keeps its newest names, so a stream of Runs can't grow it without bound
const NAME_MAX = 24;
const register: Record<Club, string[]> = {
	chess: ["Ada", "Linus"],
	drama: ["Grace", "Alan"],
};

export type Club = "chess" | "drama";

/** Adds a name to a club. A form is a trust boundary: anything that isn't a short name is ignored. */
export function signUp(club: Club, value: FormDataEntryValue | null) {
	const name = typeof value === "string" ? value.trim().slice(0, NAME_MAX) : "";

	if (name === "") {
		return;
	}

	register[club] = [...register[club], name].slice(-KEEP);
}

/** Reads one club's names the slow way, like a query to a real database. */
export async function readRegister(club: Club) {
	await new Promise((resolve) => setTimeout(resolve, 500)); // stands in for a database query

	return [...register[club]];
}
