import Link from "next/link";
import type { ReactNode } from "react";

export function StoryLink({ href, children }: { href: string; children: ReactNode }) {
	return (
		<Link
			className="self-start rounded-control font-semibold underline underline-offset-4 outline-none outline-focus focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-solid"
			href={href}
		>
			{children}
		</Link>
	);
}
