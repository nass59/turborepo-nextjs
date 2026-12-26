import { Children, isValidElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vite-plus/test";
import ErrorPage from "@/app/(site)/error";
import { siteConfig } from "@/config/site";

type ClickableProps = { children?: ReactNode; onClick?: () => void };

/** The element whose own children include `text`. The recursion ends with the finite element tree. */
function findByText(node: ReactNode, text: string): ReactElement<ClickableProps> | undefined {
	if (!isValidElement<ClickableProps>(node)) {
		return undefined;
	}

	const children = Children.toArray(node.props.children);

	if (children.includes(text)) {
		return node;
	}

	for (const child of children) {
		const found = findByText(child, text);

		if (found) {
			return found;
		}
	}

	return undefined;
}

describe("Error page", () => {
	it("offers to try again, go to the homepage or report the problem", () => {
		const html = renderToStaticMarkup(<ErrorPage retry={() => {}} />);

		expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
		expect(html).toMatch(/<button[^>]*>Try again<\/button>/);
		expect(html).toMatch(/<a[^>]* href="\/"[^>]*>Go to the homepage<\/a>/);
		expect(html).toContain(`href="${siteConfig.links.discussions}"`);
		expect(html).not.toMatch(/contact support/i);
	});

	it("never shows the error's message or stack", () => {
		const error = new Error("secret-detail");
		// Next.js also passes `error`, which the page doesn't declare: a spread lets it through the types.
		const props = { error, retry: () => {} };

		const html = renderToStaticMarkup(<ErrorPage {...props} />);

		expect(html).not.toContain("secret-detail");
		expect(html).not.toContain("error.test.tsx");
	});

	it("retries once when Try again is clicked", () => {
		const retry = vi.fn();
		const button = findByText(ErrorPage({ retry }), "Try again");

		button?.props.onClick?.();

		expect(retry).toHaveBeenCalledOnce();
	});
});
