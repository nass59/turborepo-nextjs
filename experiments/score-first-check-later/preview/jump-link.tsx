import type { ReactNode } from "react";

/** A link to another part of this page, given by its id. */
export function JumpLink({ to, children }: { to: string; children: ReactNode }) {
	return (
		<a
			className="inline-flex min-h-11 items-center rounded-control font-semibold text-base text-text underline outline-none outline-focus focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-solid"
			href={`#${to}`}
		>
			{children}
		</a>
	);
}
