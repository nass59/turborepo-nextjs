import { Badge } from "@workspace/design-system/components/ui/badge";
import { buttonVariants } from "@workspace/design-system/components/ui/button";
import { GithubIcon, RssIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Search } from "@/components/search";
import { ExperimentsMenu } from "@/components/sidebar";
import { ThemeToggle } from "@/components/theme-toggle";
import { siteConfig } from "@/config/site";
import { listExperimentLinks } from "@/lib/experiments";

export function TopBar() {
	return (
		<header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/80 px-3 backdrop-blur-md sm:gap-3 sm:px-4 md:px-6">
			<ExperimentsMenu experiments={listExperimentLinks()} />
			<Link
				className="flex items-center gap-2 rounded-full font-bold tracking-tight outline-none focus-visible:ring-2 focus-visible:ring-ring"
				href="/"
			>
				<Image alt="" height={24} priority src="/logo.svg" width={27} />
				<span className="sr-only sm:not-sr-only">{siteConfig.name}</span>
				<Badge>
					<span className="sr-only">, </span>Beta
				</Badge>
			</Link>
			<span className="hidden text-muted-foreground text-sm lg:inline">{siteConfig.tagline}</span>
			<div className="ml-auto flex items-center sm:gap-1">
				<Search experiments={listExperimentLinks()} />
				<ThemeToggle />
				<IconLink href="/feed.xml" label="RSS feed">
					<RssIcon aria-hidden />
				</IconLink>
				<IconLink href={siteConfig.links.github} label="GitHub">
					<GithubIcon aria-hidden />
				</IconLink>
				<IconLink href={siteConfig.links.twitter} label="X">
					<svg aria-hidden fill="currentColor" viewBox="0 0 24 24">
						<path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
					</svg>
				</IconLink>
			</div>
		</header>
	);
}

function IconLink({ href, label, children }: { href: string; label: string; children: ReactNode }) {
	return (
		<a
			aria-label={label}
			className={buttonVariants({ size: "icon", variant: "ghost" })}
			href={href}
			rel={href.startsWith("http") ? "noreferrer" : undefined}
		>
			{children}
		</a>
	);
}
