import { DOCS } from "../src/docs.ts";

// Opens every link of docs.ts, and exits with 1 if one no longer answers.
const results = await Promise.all(
	Object.values(DOCS).map(async (url) => {
		try {
			const { ok, status } = await fetch(url, { signal: AbortSignal.timeout(20_000) });

			return { url, ok, answer: String(status) };
		} catch (error) {
			return { url, ok: false, answer: String(error) };
		}
	}),
);

for (const { url, ok, answer } of results) {
	console.log(`${ok ? "✓" : "✗"} ${answer} ${url}`);
}

process.exitCode = results.every(({ ok }) => ok) ? 0 : 1;
