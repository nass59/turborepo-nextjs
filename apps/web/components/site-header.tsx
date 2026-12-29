import Link from "next/link";
import { NightSwitch } from "@/components/night-switch";
import { TextLink } from "@/components/text-link";
import { siteConfig } from "@/config/site";

/** It lies on top of the page, whose first part goes up behind it with `-mt-16`. */
export function SiteHeader() {
	return (
		<header className="relative z-10 h-16">
			<div className="flex h-full items-center justify-between px-4 md:px-12">
				<Link
					className="rounded-control font-bold text-xl outline-none outline-focus focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-solid"
					href="/"
				>
					{siteConfig.name}
				</Link>
				<div className="flex items-center gap-6">
					<TextLink href="/ticket">Get a ticket</TextLink>
					<NightSwitch />
				</div>
			</div>
		</header>
	);
}
