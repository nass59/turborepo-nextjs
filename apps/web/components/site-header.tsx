import Link from "next/link";
import { NightSwitch } from "@/components/night-switch";
import { siteConfig } from "@/config/site";

/** It lies on top of the page, whose first part goes up behind it with `-mt-16`. */
export function SiteHeader() {
	return (
		<header className="relative z-10 h-16">
			<div className="mx-auto flex h-full w-full max-w-6xl items-center justify-between px-4 md:px-6">
				<Link
					className="rounded-control font-bold text-lg outline-none outline-focus focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-solid"
					href="/"
				>
					{siteConfig.name}
				</Link>
				<NightSwitch />
			</div>
		</header>
	);
}
