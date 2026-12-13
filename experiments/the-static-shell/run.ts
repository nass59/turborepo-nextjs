import type { TraceEvent } from "@workspace/trace";

const round = (ms: number) => Math.round(ms * 10) / 10;

/** Visible text of the element with this id, once it's in the HTML received so far. */
function textOf(html: string, id: string) {
	const text = html
		.match(new RegExp(`id="${id}"[^>]*>(.*?)</`, "s"))?.[1]
		?.replace(/<!-- -->/g, "")
		.trim();

	if (text === undefined) {
		throw new Error(`the Demo's HTML has no readable #${id}: did its markup change?`);
	}

	return text;
}

/**
 * Runs the Demo: requests its page and yields a Trace event as each part of the response arrives.
 * Used by `record` against `next start`, and by the site's Run endpoint for a visitor's Run.
 */
export async function* run(url: URL, headers: HeadersInit = {}): AsyncGenerator<TraceEvent> {
	const start = performance.now();
	yield { type: "request-start", t: 0, data: { url: `${url.host}${url.pathname}` } };
	const res = await fetch(url, {
		cache: "no-store",
		headers: { ...Object.fromEntries(new Headers(headers)), "accept-encoding": "identity" },
	});

	if (!res.ok || !res.body) {
		throw new Error(`Demo returned ${res.status}`);
	}

	const decoder = new TextDecoder();
	let html = "";
	let bytes = 0;
	const marks = [
		{
			type: "shell-received",
			marker: 'id="shell"',
			read: () => ({ product: textOf(html, "shell"), fallback: textOf(html, "fallback") }),
		},
		{ type: "hole-received", marker: 'id="hole"', read: () => ({ stock: textOf(html, "hole") }) },
	];
	const seen = new Set<string>();

	// Ends with the response body. `html` stays small (about 10 KB), so the `includes` scans are cheap.
	for await (const chunk of res.body) {
		const t = round(performance.now() - start);
		bytes += chunk.length;
		html += decoder.decode(chunk, { stream: true });
		const arrived = marks.filter((mark) => !seen.has(mark.type) && html.includes(mark.marker));

		for (const mark of arrived) {
			seen.add(mark.type);
			yield { type: mark.type, t, data: { bytes, ...mark.read() } };
		}
	}

	yield { type: "response-end", t: round(performance.now() - start), data: { bytes } };
}
