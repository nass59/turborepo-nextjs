import { readFileSync } from "node:fs";
import { RuleTester } from "oxlint/plugins-dev";
import { describe, expect, it } from "vite-plus/test";
import plugin, { OLD_COLOURS } from "./design.ts";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: "tsx" } } });
const classes = (names: string) => `const a = <p className="${names}" />;`;

tester.run("no-theme-variant", plugin.rules["no-theme-variant"], {
	valid: [
		classes("bg-surface hover:bg-soft"),
		'const theme = "dark";',
		'const text = "dark: the theme";',
		'import a from "dark:flex";',
	],
	invalid: [
		{ code: classes("bg-surface dark:bg-soft"), errors: 1 },
		{ code: classes("md:dark:hover:p-4"), errors: 1 },
		{ code: classes("not-dark:p-4 light:p-4"), errors: 2 },
		// A class kept in a constant, or in a template, is still a class.
		{ code: 'const LINK = "dark:underline";', errors: 1 },
		{ code: "const a = cn(`dark:underline ${b}`);", errors: 1 },
	],
});

tester.run("closed-scale", plugin.rules["closed-scale"], {
	valid: [
		classes("p-4 -mt-2 gap-x-6 space-y-3 md:px-12 p-4! !p-4"),
		classes("mx-auto left-1/2 top-full inset-0"),
		// Sizes are free: a drawing or a column has the width it needs.
		classes("w-72 size-11 h-5"),
		classes("text-sm text-base/6 text-surface rounded-panel rounded-t-control rounded-full"),
		classes("duration-150 duration-explain ease-spring"),
		// `shadcn/no-arbitrary-values` reports these.
		classes("p-[13px] m-(--gap)"),
		'const step = "Step 5: the text-to-speech part";',
	],
	invalid: [
		{ code: classes("p-3.25"), errors: 1 },
		{ code: classes("p-5 -mt-7 md:hover:gap-x-9"), errors: 3 },
		{ code: classes("p-px p-5! data-[state=open]:p-5"), errors: 3 },
		{ code: classes("text-xs text-5xl/6"), errors: 2 },
		{ code: classes("rounded rounded-lg rounded-t-2xl"), errors: 3 },
		{ code: classes("duration-200 ease-linear"), errors: 2 },
		// Would ignore Slow time.
		{ code: classes("duration-700"), errors: 1 },
		{ code: 'const BOX = "p-5";', errors: 1 },
	],
});

tester.run("purpose-colours", plugin.rules["purpose-colours"], {
	valid: [
		classes("bg-surface text-quiet border-line hover:bg-soft/50 ring-focus"),
		classes("bg-transparent text-center border-2 border-b"),
	],
	invalid: [
		{ code: classes("bg-background hover:bg-card/50"), errors: 2 },
		{ code: classes("text-muted-foreground border-t-border"), errors: 2 },
		{ code: classes("fill-primary bg-chart-1"), errors: 2 },
	],
});

describe("the old look's colours", () => {
	it("are all known to the rule, so none can be used in new code", () => {
		const css = readFileSync(
			new URL("../../design-system/src/styles/globals.css", import.meta.url),
			"utf8",
		);
		const declared = [...css.matchAll(/^\s*--color-([a-z0-9-]+):/gm)].map((match) => match[1]);

		expect(declared.length).toBeGreaterThan(0);
		expect([...OLD_COLOURS.keys()].sort()).toEqual(declared.sort());
	});
});
