import type { ReactNode } from "react";

/** As wide as the site's content, with room on each side. */
export function Container({ children }: { children: ReactNode }) {
	return <div className="mx-auto w-full max-w-6xl px-4 md:px-6">{children}</div>;
}
