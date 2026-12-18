"use client";

import { CheckIcon } from "lucide-react";
import Link from "next/link";
import { isFinished, useLoaded, useVisitor } from "@/lib/visitor";

type Countable = { slug: string; steps: string[] };

/**
 * The caught up game (CONTEXT.md: Caught up): how many New Experiments are left, from this browser's
 * progress. Hidden, its space kept, until the stored progress loads, so nothing shifts or flickers.
 */
export function CaughtUpPill({ fresh }: { fresh: Countable[] }) {
	const visitor = useVisitor();
	const loaded = useLoaded();
	const left = fresh.filter((e) => !isFinished(visitor, e)).length;

	return (
		<Link
			aria-hidden={!loaded}
			className={`home-press flex items-center gap-1.5 rounded-full border bg-card px-3 py-1 font-medium text-sm no-underline outline-none focus-visible:ring-2 focus-visible:ring-ring ${loaded ? "" : "invisible"}`}
			// Caught up: what's left is the older ones, still worth exploring.
			href={left === 0 ? "/experiments" : "#new-title"}
			tabIndex={loaded ? undefined : -1}
		>
			{left === 0 ? (
				<>
					<CheckIcon aria-hidden className="size-4 text-primary" />
					You're caught up
				</>
			) : (
				<>
					<span className="size-2 rounded-full bg-primary" />
					{left} New to try
				</>
			)}
		</Link>
	);
}

/** A stack tile's tally: "5 of 18 Finished", hidden with its space kept until progress loads. */
export function StackTally({ experiments }: { experiments: Countable[] }) {
	const visitor = useVisitor();
	const loaded = useLoaded();
	const done = experiments.filter((e) => isFinished(visitor, e)).length;

	return (
		<span className={`font-mono text-muted-foreground text-xs ${loaded ? "" : "invisible"}`}>
			{done} of {experiments.length} Finished
		</span>
	);
}
