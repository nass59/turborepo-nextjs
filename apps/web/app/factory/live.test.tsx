import type { FloorState } from "@workspace/factory-report";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import { STOPS } from "@/lib/factory";
import { LiveNotes, nowAt, Queues, Signals } from "./live";

const queue = (total: number) => ({
	total,
	crates: Math.min(total, 5),
	more: Math.max(total - 5, 0),
});
const busy: FloorState = {
	newToday: queue(2),
	triage: queue(7),
	toConfirm: 3,
	draft: queue(1),
	toMerge: 0,
	ci: "red",
	retest: { lamp: "green", at: "2026-12-20T05:02:00Z" },
};

/** What a visitor or a screen reader can read in the markup: its text and its labels, not its coordinates. */
function readable(floor: FloorState | null): string {
	const markup = renderToStaticMarkup(
		<>
			<svg>
				<Queues floor={floor} />
				<Signals floor={floor} />
			</svg>
			<LiveNotes floor={floor} />
		</>,
	);
	const labels = [...markup.matchAll(/aria-label="([^"]*)"/g)].map((m) => m[1]);
	const text = [markup.replaceAll(/<[^>]*>/g, " "), ...labels].join(" ");

	// React escapes an apostrophe as &#x27;, whose digits aren't on the page.
	return text.replaceAll(/&#x([\da-f]+);/gi, (_, hex: string) =>
		String.fromCodePoint(Number.parseInt(hex, 16)),
	);
}

describe("the live floor", () => {
	it("shows no number at all when GitHub can't be read", () => {
		const words = readable(null);
		const signs = STOPS.map((stop) => nowAt(stop.id, null));

		expect(words).not.toMatch(/\d/);
		expect(signs.every((sign) => sign === null)).toBe(true);
	});

	it("keeps the lamps dark, with no tick or cross, when GitHub can't be read", () => {
		const markup = renderToStaticMarkup(
			<svg>
				<Signals floor={null} />
			</svg>,
		);

		expect(markup.match(/data-lamp="off"/g)).toHaveLength(2);
		expect(markup).not.toContain("<path");
	});

	it("says what waits for you at each Gate and links to the list on GitHub", () => {
		const markup = renderToStaticMarkup(<LiveNotes floor={busy} />);

		expect(markup).toContain(">3 to confirm<");
		expect(markup).toContain(">nothing to merge<");
		expect(markup).toContain("label%3Atriage-proposed");
		expect(markup).toContain("label%3Aagent-draft");
	});

	it("tags the crates past the fifth at a door", () => {
		const words = readable(busy);

		expect(words).toContain("+2");
	});

	it("carries a lamp's state in words, not colour alone", () => {
		const words = readable(busy);

		expect(words).toContain("CI's last run failed");
		expect(nowAt("ci", busy)).toBe("The last CI run on main failed.");
		expect(nowAt("retest", busy)).toBe("The last Retest passed, on 2026-12-20 at 05:02 UTC.");
	});

	it("gives every Station and Gate on the line its exact count", () => {
		expect(nowAt("intake", busy)).toBe("2 new Sources today.");
		expect(nowAt("triage", busy)).toBe("7 Sources wait for a triage proposal.");
		expect(nowAt("confirm", busy)).toBe("3 proposals wait for you to confirm.");
		expect(nowAt("draft", busy)).toBe("1 confirmed Source waits for a draft.");
		expect(nowAt("merge", busy)).toBe("0 drafts wait for you to merge.");
	});
});
