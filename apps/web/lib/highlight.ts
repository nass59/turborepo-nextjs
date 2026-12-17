import { type BundledLanguage, bundledLanguages, codeToTokens } from "shiki";

/** A trailing `// probe` marks a Probe (CONTEXT.md): a line that only records the Trace. */
const PROBE = /\s*\/\/ probe$/;

/**
 * Splits code into lines of tokens with their light and dark colors, and lists the Probe lines
 * (from 1) with their marker removed.
 * Cached: Shiki reads the current time, which a prerender only allows inside a cache.
 */
export async function highlight(code: string, path: string) {
	"use cache";
	const ext = path.split(".").pop() ?? "";
	const source = code.trimEnd().split("\n");
	const probes = source.flatMap((line, i) => (PROBE.test(line) ? [i + 1] : []));
	// The `in` check below proves `ext` is a Shiki language; TypeScript can't narrow a string by it.
	const { tokens } = await codeToTokens(source.map((line) => line.replace(PROBE, "")).join("\n"), {
		lang: ext in bundledLanguages ? (ext as BundledLanguage) : "text",
		themes: { light: "github-light-default", dark: "github-dark-default" },
		defaultColor: false,
	});

	return {
		lines: tokens.map((line) => line.map((t) => ({ text: t.content, style: t.htmlStyle }))),
		probes,
	};
}
