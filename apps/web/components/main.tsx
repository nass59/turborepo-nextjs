import type { ReactNode } from "react";

/** The page's content, where the skip link leads. */
export function Main({ children }: { children: ReactNode }) {
	return (
		<main
			// Use aria-label for robustness even if header/site-title changes.
			aria-label="Main content"
			className="flex min-w-0 flex-1 flex-col"
			data-a11y="main"
			id="main-content"
			tabIndex={-1}
		>
			{children}
		</main>
	);
}
