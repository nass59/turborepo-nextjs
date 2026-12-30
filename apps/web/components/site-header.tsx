import { AirlineLogo } from "@workspace/design-system/logos/airline-logo";
import Link from "next/link";
import { Suspense } from "react";
import { HeaderColours } from "@/components/header-colours";
import { NightSwitch } from "@/components/night-switch";
import { TextLink } from "@/components/text-link";
import { siteConfig } from "@/config/site";

/** It lies on top of the page, whose first part goes up behind it with `-mt-16`. */
export function SiteHeader() {
	const content = (
		<div className="flex h-16 items-center justify-between px-4 md:px-12">
			<Link
				className="group h-10 rounded-control outline-none outline-focus focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-solid md:h-11"
				href="/"
			>
				<span className="sr-only">{siteConfig.name}</span>
				<AirlineLogo />
			</Link>
			<div className="ml-auto flex items-center gap-6">
				<TextLink href="/ticket">Get a ticket</TextLink>
				<NightSwitch />
			</div>
		</div>
	);

	return (
		<header className="relative z-10 h-16">
			{/* The address of an unknown Island is only known when it is asked for. */}
			<Suspense fallback={content}>
				<HeaderColours>{content}</HeaderColours>
			</Suspense>
		</header>
	);
}
