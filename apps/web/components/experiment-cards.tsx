"use client";

import { type Level, LEVELS } from "@workspace/trace";
import { SegmentedControl, SegmentedControlItem } from "@ui-sdk/react/segmented-control";
import { track } from "@vercel/analytics";
import { CheckIcon } from "lucide-react";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { type ReactNode, Suspense } from "react";
import { Inline } from "@/components/inline";
import { FilterPills } from "@/components/filter-pills";
import {
	type ExperimentLink,
	filterByLevels,
	filterByTags,
	listTags,
	type SortBy,
	sortExperiments,
	timeNeeded,
} from "@/lib/navigation";
import { isFinished, useVisitor } from "@/lib/visitor";

type Props = { experiments: ExperimentLink[] };
type View = { tags: string[]; levels: Level[]; sort: SortBy };

/**
 * Every Experiment as a card, filterable by Tag and Level and sortable, with the visitor's progress.
 * The view lives in the URL (`?tag=nextjs&level=Advanced&sort=topic`), so a link can open it filtered.
 */
export function ExperimentCards({ experiments }: Props) {
	// The URL is read inside Suspense, so the page still prerenders: the shell shows the default view.
	return (
		<Suspense fallback={<Cards experiments={experiments} onChange={() => {}} view={DEFAULT} />}>
			<CardsFromUrl experiments={experiments} />
		</Suspense>
	);
}

const DEFAULT: View = { tags: [], levels: [], sort: "shipped" };

function CardsFromUrl({ experiments }: Props) {
	const pathname = usePathname();
	const params = useSearchParams();
	const known = listTags(experiments);
	const view: View = {
		tags: params.getAll("tag").filter((t) => known.includes(t)),
		// Only the known Levels pass the filter, so each one left is a Level.
		levels: params.getAll("level").filter((l) => LEVELS.includes(l as Level)) as Level[],
		sort: params.get("sort") === "topic" ? "topic" : "shipped",
	};
	// Next.js keeps useSearchParams in step with replaceState, without a server round trip.
	const onChange = ({ tags, levels, sort }: View) => {
		const next = new URLSearchParams([
			...tags.map((t) => ["tag", t]),
			...levels.map((l) => ["level", l]),
		]);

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
	const shown = sortExperiments(
		filterByLevels(filterByTags(experiments, view.tags), view.levels),
		view.sort,
	);

	return (
		<section aria-labelledby="experiments-title" className="flex flex-col gap-4">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<h2 className="font-semibold text-xl" id="experiments-title">
					{experiments.length} Experiments
				</h2>
				<div className="flex flex-wrap items-center gap-3">
					<FilterPills
						label="Tag"
						onChange={(tags) => onChange({ ...view, tags })}
						options={listTags(experiments)}
						value={view.tags}
					/>
					<FilterPills
						label="Level"
						onChange={(levels) => onChange({ ...view, levels })}
						options={LEVELS}
						value={view.levels}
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
						<SegmentedControlItem className={SORT_ITEM} value="topic">
							A–Z
						</SegmentedControlItem>
					</SegmentedControl>
				</div>
			</div>
			{shown.length === 0 && (
				<p className="text-muted-foreground text-sm">No Experiment matches these filters yet.</p>
			)}
			<ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
				{shown.map((e) => (
					<li key={e.slug}>
						<Card experiment={e} />
					</li>
				))}
			</ul>
		</section>
	);
}

const SORT_ITEM =
	"rounded-full px-2.5 py-0.5 font-semibold text-muted-foreground text-xs outline-none transition-colors duration-150 ease-out hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-checked:bg-foreground data-checked:text-background";

/** One Experiment as a card; `badge` sits after its Topic, like the New label on the homepage. */
export function Card({ experiment: e, badge }: { experiment: ExperimentLink; badge?: ReactNode }) {
	const finished = isFinished(useVisitor(), e);

	return (
		<Link
			className="flex h-full flex-col overflow-hidden rounded-2xl border bg-card no-underline outline-none transition-colors duration-150 ease-out hover:border-foreground/40 focus-visible:ring-2 focus-visible:ring-ring"
			href={e.path}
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
				<span className="flex flex-wrap items-center justify-between gap-1.5 font-mono text-muted-foreground text-xs">
					<span className="font-semibold text-foreground" data-topic>
						{e.topic}
					</span>
					{badge}
				</span>
				<span className="font-semibold text-lg leading-snug">{e.title}</span>
				<span className="flex-1 text-muted-foreground text-sm">
					<Inline text={e.summary} />
				</span>
				<span className="flex flex-wrap items-center justify-between gap-1.5 text-muted-foreground text-xs">
					<span>
						{/* The time needed is told by the number of Steps, so a Hands-on Experiment gives none. */}
						{e.level} · {e.steps.length > 0 && `${timeNeeded(e.steps.length)} · `}
						{e.live ? "Live" : "Recorded"}
					</span>
					{finished && (
						<span className="flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 font-semibold text-foreground">
							<CheckIcon aria-hidden className="size-3.5" />
							Finished
						</span>
					)}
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
