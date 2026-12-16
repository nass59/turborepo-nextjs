"use client";

import { track } from "@vercel/analytics";
import Link from "next/link";
import { useState } from "react";
import { Inline } from "@/components/inline";
import { TagFilter } from "@/components/tag-filter";
import { type ExperimentLink, filterByTags, listTags } from "@/lib/navigation";
import { useVisitor } from "@/lib/visitor";

type Props = { experiments: ExperimentLink[] };

/** Every Experiment as a card, filterable by Tag, with the visitor's progress. */
export function ExperimentCards({ experiments }: Props) {
	const [tags, setTags] = useState<string[]>([]);
	const { progress } = useVisitor();
	const shown = filterByTags(experiments, tags);

	return (
		<section aria-labelledby="experiments-title" className="flex flex-col gap-4">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<h2 className="font-semibold text-xl" id="experiments-title">
					{experiments.length} Experiments
				</h2>
				<TagFilter onChange={setTags} tags={listTags(experiments)} value={tags} />
			</div>
			{shown.length === 0 && (
				<p className="text-muted-foreground text-sm">No Experiment has these Tags yet.</p>
			)}
			<ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
				{shown.map((e) => (
					<li key={e.slug}>
						<Card experiment={e} reached={progress[e.slug]} />
					</li>
				))}
			</ul>
		</section>
	);
}

function Card({ experiment: e, reached }: { experiment: ExperimentLink; reached?: number }) {
	return (
		<Link
			className="flex h-full flex-col gap-3 rounded-2xl border bg-card p-5 no-underline outline-none transition-colors duration-150 ease-out hover:border-foreground/40 focus-visible:ring-2 focus-visible:ring-ring"
			href={`/${e.slug}/1`}
			onClick={() => track("card-opened", { slug: e.slug })}
		>
			<span className="flex flex-wrap items-center gap-1.5 font-mono text-muted-foreground text-xs">
				{e.tags.join(" · ")}
				{e.live && (
					<span className="rounded-full border border-foreground px-2 font-semibold text-foreground">
						Live
					</span>
				)}
			</span>
			<span className="font-semibold text-lg leading-snug">{e.title}</span>
			<span className="flex-1 text-muted-foreground text-sm">
				<Inline text={e.summary} />
			</span>
			<span className="font-mono text-muted-foreground text-xs">
				{reached ? (
					<>
						<span className="sr-only">Progress: Step </span>
						{Math.min(reached, e.steps.length)}/{e.steps.length} Steps
					</>
				) : (
					`${e.steps.length} Steps`
				)}
			</span>
		</Link>
	);
}
