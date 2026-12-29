import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import ErrorPage from "@/app/error";

describe("Error page", () => {
	it("offers to try again or go to the homepage", () => {
		const html = renderToStaticMarkup(<ErrorPage retry={() => {}} />);

		expect(html).toMatch(/<button[^>]*>Try again<\/button>/);
		expect(html).toMatch(/<a[^>]* href="\/"[^>]*>Go to the homepage<\/a>/);
	});

	it("never shows the error's message", () => {
		// Next.js also passes `error`, which the page doesn't declare: a spread lets it through the types.
		const props = { error: new Error("secret-detail"), retry: () => {} };

		const html = renderToStaticMarkup(<ErrorPage {...props} />);

		expect(html).not.toContain("secret-detail");
	});
});
