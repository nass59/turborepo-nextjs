import { describe, expect, it } from "vite-plus/test";
import { playsVisits, visitsFor } from "../scripts/smoke-visits";

describe("visitsFor", () => {
	it("asks for each Experiment the pull request changes, once", () => {
		const files = [
			"experiments/two/visits.ts",
			"experiments/one/page.tsx",
			"experiments/two/preview/page.tsx",
		];

		expect(visitsFor(files)).toBe("one two");
	});

	it.each(["apps/web/app/layout.tsx", "packages/design-system/src/card.tsx", "pnpm-lock.yaml"])(
		"adds the newest Experiment when %s changes",
		(file) => {
			expect(visitsFor([file])).toBe("newest");
			expect(visitsFor([file, "experiments/one/page.tsx"])).toBe("newest one");
		},
	);

	it("asks for nothing when no page can change, so that main's full run is reused", () => {
		expect(visitsFor(["docs/adr/README.md", ".github/workflows/ci.yml", ""])).toBeUndefined();
	});
});

describe("playsVisits", () => {
	const entry = (slug: string, published: string, preview = false) => ({
		slug,
		preview,
		experiment: { published },
	});
	const old = entry("old", "2026-01-01");
	const recent = entry("recent", "2026-02-01");
	const draft = entry("draft", "2026-03-01", true);
	const entries = [old, recent, draft];
	const played = (asked?: string) =>
		entries.filter((e) => playsVisits(e, entries, asked)).map((e) => e.slug);

	it("plays every Experiment when nothing was asked", () => {
		expect(played()).toEqual(["old", "recent", "draft"]);
	});

	it("plays only the Experiments asked for", () => {
		expect(played("draft old")).toEqual(["old", "draft"]);
	});

	it("reads newest as the last one published, never one in preview", () => {
		expect(played("newest")).toEqual(["recent"]);
	});
});
