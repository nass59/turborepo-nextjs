"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { siteConfig } from "@/config/site";

// An allowlist of whole paths, so an Experiment, a Demo page or a 404 never gets a footer. The first
// layout segment is not enough: `/experiments/nope` matches `/[experiment]/[step]` and shares it.
const SHOWS_FOOTER = ["/", "/experiments", "/factory"];

/** The site's name, tagline and links, under the pages that are not an Experiment. */
export function Footer() {
	// The path is read inside Suspense, like the sidebar's, so the dynamic routes still prerender.
	return (
		<Suspense fallback={null}>
			<FooterOnListedRoutes />
		</Suspense>
	);
}

function FooterOnListedRoutes() {
	return SHOWS_FOOTER.includes(usePathname()) ? <FooterContent /> : null;
}

function FooterContent() {
	return (
		<footer className="border-t">
			<div className="mx-auto flex w-full max-w-6xl flex-wrap justify-between gap-x-16 gap-y-8 px-4 py-10 text-sm md:px-6">
				<div className="flex flex-col gap-1">
					<p className="font-bold tracking-tight">{siteConfig.name}</p>
					<p className="text-muted-foreground">{siteConfig.tagline}</p>
				</div>
				<nav aria-label="Footer" className="flex flex-wrap gap-x-16 gap-y-8">
					<div className="flex flex-col gap-2">
						<p className="font-semibold" id="footer-site">
							Site
						</p>
						<ul aria-labelledby="footer-site" className="flex flex-col gap-2">
							<li>
								<Link className={LINK} href="/experiments">
									All Experiments
								</Link>
							</li>
							<li>
								<Link className={LINK} href="/factory">
									How this site builds itself
								</Link>
							</li>
							<li>
								<a className={LINK} href="/feed.xml">
									RSS feed
								</a>
							</li>
						</ul>
					</div>
					<div className="flex flex-col gap-2">
						<p className="font-semibold" id="footer-project">
							Project
						</p>
						<ul aria-labelledby="footer-project" className="flex flex-col gap-2">
							<li>
								<a className={LINK} href={siteConfig.links.github} rel="noreferrer">
									GitHub
								</a>
							</li>
							<li>
								<a className={LINK} href={siteConfig.links.discussions} rel="noreferrer">
									Discussions
								</a>
							</li>
							<li>
								<a className={LINK} href={siteConfig.links.twitter} rel="noreferrer">
									X
								</a>
							</li>
						</ul>
					</div>
				</nav>
			</div>
		</footer>
	);
}

const LINK =
	"rounded-sm text-muted-foreground outline-none transition-colors duration-150 ease-out hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring";
