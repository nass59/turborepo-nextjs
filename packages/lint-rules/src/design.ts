import type { RuleTester } from "oxlint/plugins-dev";

// The Hands-on look is made of few choices (ADR 0020). `@shadcn/lint` rejects a value written by hand, such as
// `p-[13px]`; these rules reject what Tailwind accepts and we don't. They read every string in a file, not only
// `className`: a class kept in a constant is still a class.

type Rule = Parameters<RuleTester["run"]>[1];

/** A class cut into its variants and the utility: `md:hover:-mt-2!` is ["md", "hover"] and "mt-2". */
type Class = { text: string; variants: string[]; utility: string };

/** Splits on the colons that are not inside brackets: `data-[a:b]:p-4` has one variant. O(n) in letters. */
function splitVariants(text: string): string[] {
	const parts = [""];
	let depth = 0;

	for (const letter of text) {
		if (letter === "[" || letter === "(") {
			depth++;
		} else if (letter === "]" || letter === ")") {
			depth--;
		}

		if (letter === ":" && depth === 0) {
			parts.push("");
		} else {
			parts[parts.length - 1] += letter;
		}
	}

	return parts;
}

function readClass(text: string): Class {
	const parts = splitVariants(text);
	const last = parts.pop() ?? "";

	return {
		text,
		variants: parts,
		utility: last.replace(/^!/, "").replace(/!$/, "").replace(/^-/, ""),
	};
}

/** A rule that looks at each class of a file; `problem` says what is wrong with one, if anything. */
function classRule(description: string, problem: (name: Class) => string | undefined): Rule {
	return {
		meta: { type: "problem", docs: { description }, messages: { problem: "{{text}}" } },
		create(context) {
			const check = (node: unknown, value: string) => {
				for (const text of value.split(/\s+/).filter(Boolean)) {
					const found = problem(readClass(text));

					if (found) {
						context.report({
							node: node as never,
							messageId: "problem",
							data: { text: `"${text}" ${found} See docs/agents/design-rules.md.` },
						});
					}
				}
			};

			return {
				Literal(node) {
					const isImport =
						node.parent?.type.startsWith("Import") || node.parent?.type.startsWith("Export");

					if (typeof node.value === "string" && !isImport) {
						check(node, node.value);
					}
				},
				TemplateElement(node) {
					check(node, node.value.cooked ?? "");
				},
			};
		},
	};
}

const THEME_VARIANTS = new Set(["dark", "light", "not-dark", "not-light"]);

type Scale = {
	name: string;
	/** Reads a value of this scale out of a utility; anything else is not its business. */
	pattern: RegExp;
	allowed: string[];
};

/** Every value new code may use. One is missing? Propose it in the pull request, and add it here. */
export const SCALES: Scale[] = [
	{
		name: "spacing",
		pattern:
			/^(?:scroll-)?(?:p|m)[xytrblse]?-(\d+(?:\.\d+)?|px)$|^(?:gap|gap-x|gap-y|space-x|space-y|inset|inset-x|inset-y|top|right|bottom|left|start|end)-(\d+(?:\.\d+)?|px)$/,
		allowed: ["0", "1", "2", "3", "4", "6", "8", "12", "16", "24"],
	},
	{
		name: "text size",
		pattern: /^text-(xs|sm|base|lg|\d?xl)(?:\/.+)?$/,
		allowed: ["sm", "base", "lg", "xl", "2xl", "4xl", "6xl"],
	},
	{
		name: "corner",
		pattern:
			/^rounded(?:-(?:[trblse]|tl|tr|bl|br|ss|se|es|ee))?(?:-(none|xs|sm|md|lg|\d?xl|full|control|panel))?$/,
		allowed: ["none", "control", "panel", "full"],
	},
	{ name: "duration", pattern: /^duration-(\d+|explain)$/, allowed: ["150", "300", "explain"] },
	{
		name: "easing",
		pattern: /^ease-(linear|in|out|in-out|initial|spring)$/,
		allowed: ["out", "in-out", "spring"],
	},
];

function offScale({ utility }: Class): string | undefined {
	for (const { name, pattern, allowed } of SCALES) {
		const match = pattern.exec(utility);

		if (!match) {
			continue;
		}

		const value = match.slice(1).find((group) => group !== undefined);

		return value && allowed.includes(value)
			? undefined
			: `is not in the ${name} scale. Use one of: ${allowed.join(", ")}.`;
	}

	return undefined;
}

/** The old look's colours, and the name that replaces each: they have no value for X-ray. */
export const OLD_COLOURS = new Map<string, string | undefined>([
	["accent", "soft"],
	["accent-foreground", "text"],
	["background", "page"],
	["border", "line"],
	["canvas", "soft"],
	["card", "surface"],
	["card-foreground", "text"],
	["chart-1", undefined],
	["chart-2", undefined],
	["chart-3", undefined],
	["chart-4", undefined],
	["chart-5", undefined],
	["destructive", "refused"],
	["destructive-foreground", undefined],
	["dots", "line"],
	["foreground", "text"],
	["input", "line"],
	["logo", undefined],
	["logo-edge", undefined],
	["muted", "soft"],
	["muted-foreground", "quiet"],
	["popover", "surface"],
	["popover-foreground", "text"],
	["primary", "action"],
	["primary-foreground", "on-action"],
	["ring", "focus"],
	["scrim", undefined],
	["secondary", "soft"],
	["secondary-foreground", "text"],
	["sidebar", "surface"],
	["sidebar-accent", "soft"],
	["sidebar-accent-foreground", "text"],
	["sidebar-border", "line"],
	["sidebar-foreground", "text"],
	["sidebar-primary", "action"],
	["sidebar-primary-foreground", "on-action"],
	["sidebar-ring", "focus"],
	["trace-replay", undefined],
	["trace-run", "confirmed"],
]);

const COLOUR =
	/^(?:bg|text|fill|stroke|from|via|to|shadow|outline|decoration|divide|accent|caret|placeholder|(?:border|ring)(?:-(?:[xytrblse]|offset))?)-([a-z][a-z0-9-]*)(?:\/.+)?$/;

function oldColour({ utility }: Class): string | undefined {
	const name = COLOUR.exec(utility)?.[1];

	if (!name || !OLD_COLOURS.has(name)) {
		return undefined;
	}

	const replacement = OLD_COLOURS.get(name);

	return `is a colour of the old look. Use ${replacement ? `\`${replacement}\`` : "a colour named by its purpose"}.`;
}

const plugin: {
	meta: { name: string };
	rules: Record<"no-theme-variant" | "closed-scale" | "purpose-colours", Rule>;
} = {
	meta: { name: "design" },
	rules: {
		"no-theme-variant": classRule(
			"One value per colour, whatever the theme",
			({ variants, utility }) =>
				// Nothing after the colon is a sentence, such as "dark: the theme".
				utility && variants.some((variant) => THEME_VARIANTS.has(variant))
					? "styles one theme only. A colour already has its value for light, dark and X-ray."
					: undefined,
		),
		"closed-scale": classRule("Spacing, text, corners and motion come from short lists", offScale),
		"purpose-colours": classRule("New code names a colour by its purpose", oldColour),
	},
};

export default plugin;
