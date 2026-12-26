"use client";

import { Button, buttonVariants } from "@workspace/design-system/components/ui/button";
import Link from "next/link";
import { siteConfig } from "@/config/site";

/** Shown in place of a page that threw. The error itself is never read, so nothing of it can leak. */
export default function ErrorPage({ retry }: { retry: () => void }) {
	return (
		<div className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-4 py-10 md:px-6 md:py-14">
			<header className="flex max-w-2xl flex-col gap-3">
				<h1 className="text-balance font-bold text-3xl tracking-tight md:text-4xl">
					Something went wrong
				</h1>
				<p className="text-pretty text-lg text-muted-foreground">
					This page failed to load, and trying again may fix it.
				</p>
			</header>
			<div className="flex flex-wrap items-center gap-3">
				<Button onClick={() => retry()}>Try again</Button>
				<Link className={buttonVariants({ variant: "secondary" })} href="/">
					Go to the homepage
				</Link>
				<a
					className="rounded-sm px-2.5 text-muted-foreground text-sm outline-none transition-colors duration-150 ease-out hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
					href={siteConfig.links.discussions}
					rel="noreferrer"
				>
					Report the problem
				</a>
			</div>
		</div>
	);
}
