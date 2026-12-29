import Link from "next/link";
import { siteConfig } from "@/config/site";

export function SiteHeader() {
	return (
		<header className="border-line border-b">
			<div className="mx-auto w-full max-w-6xl px-4 py-4 md:px-6">
				<Link
					className="rounded-control font-semibold outline-none outline-focus focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-solid"
					href="/"
				>
					{siteConfig.name}
				</Link>
			</div>
		</header>
	);
}
