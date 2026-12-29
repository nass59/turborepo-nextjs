import Link from "next/link";
import type { ReactNode } from "react";

/** A link to another page of the site, on its own or in a sentence. */
export function TextLink({ href, children }: { href: string; children: ReactNode }) {
	return (
		<Link
			className="rounded-control font-semibold underline underline-offset-4 outline-none outline-focus focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-solid"
			href={href}
		>
			{children}
		</Link>
	);
}
