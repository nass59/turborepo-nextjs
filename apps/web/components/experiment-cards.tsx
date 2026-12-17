"use client";

import { SegmentedControl, SegmentedControlItem } from "@ui-sdk/react/segmented-control";
import { track } from "@vercel/analytics";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Inline } from "@/components/inline";
import { TagFilter } from "@/components/tag-filter";
import {
	type ExperimentLink,
	filterByTags,
	listTags,
	type SortBy,
	shippedLabel,
	sortExperiments,
} from "@/lib/navigation";
import { useVisitor } from "@/lib/visitor";

type Props = { experiments: ExperimentLink[] };
type View = { tags: string[]; sort: SortBy };

/**
 * Every Experiment as a card, filterable by Tag and sortable, with the visitor's progress. The view
 * lives in the URL (`?tag=nextjs&sort=title`), so a link can open it filtered.
 */
export function ExperimentCards({ experiments }: Props) {
	// The URL is read inside Suspense, so the page still prerenders: the shell shows the default view.
	return (
		<Suspense fallback={<Cards experiments={experiments} onChange={() => {}} view={DEFAULT} />}>
			<CardsFromUrl experiments={experiments} />
		</Suspense>
	);
}

const DEFAULT: View = { tags: [], sort: "shipped" };

function CardsFromUrl({ experiments }: Props) {
	const pathname = usePathname();
	const params = useSearchParams();
	const known = listTags(experiments);
	const view: View = {
		tags: params.getAll("tag").filter((t) => known.includes(t)),
		sort: params.get("sort") === "title" ? "title" : "shipped",
	};
	// Next.js keeps useSearchParams in step with replaceState, without a server round trip.
	const onChange = ({ tags, sort }: View) => {
		const next = new URLSearchParams(tags.map((t) => ["tag", t]));

		if (sort !== DEFAULT.sort) {
			next.set("sort", sort);
		}

		const query = next.toString();
		window.history.replaceState(null, "", query ? `${pathname}?${query}` : pathname);
	};

	return <Cards experiments={experiments} onChange={onChange} view={view} />;
}

function Cards({
	experiments,
	view,
	onChange,
}: Props & { view: View; onChange: (view: View) => void }) {
	const { progress } = useVisitor();
	const shown = sortExperiments(filterByTags(experiments, view.tags), view.sort);

	return (
		<section aria-labelledby="experiments-title" className="flex flex-col gap-4">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<h2 className="font-semibold text-xl" id="experiments-title">
					{experiments.length} Experiments
				</h2>
				<div className="flex flex-wrap items-center gap-3">
					<TagFilter
						onChange={(tags) => onChange({ ...view, tags })}
						tags={listTags(experiments)}
						value={view.tags}
					/>
					<SegmentedControl
						aria-label="Sort"
						className="flex rounded-full border p-0.5"
						onValueChange={(sort) => sort && onChange({ ...view, sort })}
						value={view.sort}
					>
						<SegmentedControlItem className={SORT_ITEM} value="shipped">
							Newest
						</SegmentedControlItem>
						<SegmentedControlItem className={SORT_ITEM} value="title">
							A–Z
						</SegmentedControlItem>
					</SegmentedControl>
				</div>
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

const SORT_ITEM =
	"rounded-full px-2.5 py-0.5 font-semibold text-muted-foreground text-xs outline-none transition-colors duration-150 ease-out hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-checked:bg-foreground data-checked:text-background";

function Card({ experiment: e, reached }: { experiment: ExperimentLink; reached?: number }) {
	return (
		<Link
			className="flex h-full flex-col overflow-hidden rounded-2xl border bg-card no-underline outline-none transition-colors duration-150 ease-out hover:border-foreground/40 focus-visible:ring-2 focus-visible:ring-ring"
			href={`/${e.slug}/1`}
			onClick={() => track("card-opened", { slug: e.slug })}
		>
			{/* The scene at Step 1; decorative, since the title beside it names the Experiment. */}
			{e.thumbnail && (
				<span className="border-b">
					<Thumb className="dark:hidden" src={e.thumbnail.light} />
					<Thumb className="hidden dark:block" src={e.thumbnail.dark} />
				</span>
			)}
			<span className="flex flex-1 flex-col gap-3 p-5">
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
				<span className="flex flex-wrap justify-between gap-2 font-mono text-muted-foreground text-xs">
					<span>
						Shipped <time dateTime={e.shipped.date}>{shippedLabel(e.shipped)}</time>
					</span>
					<span>
						{reached ? (
							<>
								<span className="sr-only">Progress: Step </span>
								{Math.min(reached, e.steps.length)}/{e.steps.length} Steps
							</>
						) : (
							`${e.steps.length} Steps`
						)}
					</span>
				</span>
			</span>
		</Link>
	);
}

/** One theme's thumbnail; the other is hidden by CSS, so the first paint matches the theme. */
function Thumb({ className, src }: { className: string; src: StaticImageData }) {
	return (
		<Image
			alt=""
			className={`aspect-[40/21] w-full object-cover ${className}`}
			placeholder="blur"
			sizes="(min-width: 1024px) 22rem, (min-width: 640px) 50vw, 100vw"
			src={src}
		/>
	);
}
