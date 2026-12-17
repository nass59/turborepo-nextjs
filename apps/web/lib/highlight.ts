import { type BundledLanguage, bundledLanguages, codeToTokens } from "shiki";

/**
 * Splits code into lines of tokens with their light and dark colors.
 * Cached: Shiki reads the current time, which a prerender only allows inside a cache.
 */
export async function highlight(code: string, path: string) {
	"use cache";
	const ext = path.split(".").pop() ?? "";
	// The `in` check below proves `ext` is a Shiki language; TypeScript can't narrow a string by it.
	const { tokens } = await codeToTokens(code.trimEnd(), {
		lang: ext in bundledLanguages ? (ext as BundledLanguage) : "text",
		themes: { light: "github-light-default", dark: "github-dark-default" },
		defaultColor: false,
	});

	return tokens.map((line) => line.map((t) => ({ text: t.content, style: t.htmlStyle })));
}
