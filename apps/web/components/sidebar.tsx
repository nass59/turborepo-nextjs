"use client";

import {
	Drawer,
	DrawerBackdrop,
	DrawerContent,
	DrawerTitle,
	DrawerTrigger,
} from "@ui-sdk/react/drawer";
import { buttonVariants } from "@workspace/design-system/components/ui/button";
import { cn } from "@workspace/design-system/lib/utils";
import { BookmarkIcon, MenuIcon } from "lucide-react";
import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { Suspense, useState } from "react";
import { FilterPills } from "@/components/filter-pills";
import { type ExperimentLink, filterByTags, listTags } from "@/lib/navigation";
import { isFinished, useVisitor, type Visitor } from "@/lib/visitor";

type Props = { experiments: ExperimentLink[] };

export function Sidebar({ experiments }: Props) {
	return (
		<Suspense fallback={<SidebarNav experiments={experiments} />}>
			<SidebarOffHome experiments={experiments} />
		</Suspense>
	);
}

// `/` and `/experiments` already list every Experiment as a card. The segment is read inside
// Suspense, like CurrentList below, so each route still prerenders with or without the sidebar.
const LISTS_CARDS = ["(home)", "experiments"];

function SidebarOffHome(props: Props) {
	return LISTS_CARDS.includes(useSelectedLayoutSegment() ?? "") ? null : <SidebarNav {...props} />;
}

function SidebarNav({ experiments }: Props) {
	return (
		<nav
			aria-label="Experiments"
			className="sticky top-14 hidden h-[calc(100dvh-3.5rem)] w-64 shrink-0 flex-col gap-5 overflow-y-auto border-r px-4 py-6 2xl:flex"
		>
			<Experiments experiments={experiments} />
		</nav>
	);
}

// Below 2xl the sidebar would squeeze the Visualization, so the same list opens from the top bar.
export function ExperimentsMenu({ experiments }: Props) {
	const [open, setOpen] = useState(false);

	return (
		<Drawer onOpenChange={setOpen} open={open} preventEdgeSwipe side="left">
			<DrawerTrigger
				aria-label="Experiments"
				className={cn(buttonVariants({ size: "icon", variant: "ghost" }), "2xl:hidden")}
			>
				<MenuIcon aria-hidden />
			</DrawerTrigger>
			<DrawerBackdrop className="bg-black/30" />
			<DrawerContent className="h-full w-72 max-w-[85vw] overflow-y-auto border-r bg-background px-4 py-6">
				<DrawerTitle className="sr-only">Experiments</DrawerTitle>
				{/* Following a link keeps the layout mounted, so the drawer closes itself. */}
				<nav
					aria-label="Experiments"
					className="flex flex-col gap-5"
					onClick={(event) => {
						if ((event.target as Element).closest("a")) {
							setOpen(false);
						}
					}}
				>
					<Experiments experiments={experiments} />
				</nav>
			</DrawerContent>
		</Drawer>
	);
}

function Experiments({ experiments }: Props) {
	const [tags, setTags] = useState<string[]>([]);
	const shown = filterByTags(experiments, tags);

	return (
		<>
			<FilterPills label="Tag" onChange={setTags} options={listTags(experiments)} value={tags} />
			<Suspense fallback={<List current={null} experiments={shown} />}>
				<CurrentList experiments={shown} />
			</Suspense>
			<div className="mt-auto flex flex-col">
				<Link className={FOOT_LINK} href="/experiments">
					All Experiments, as cards →
				</Link>
				<Link className={FOOT_LINK} href="/factory">
					How this site builds itself →
				</Link>
			</div>
		</>
	);
}

const FOOT_LINK =
	"rounded-xl px-3 py-2 text-muted-foreground text-sm outline-none transition-colors duration-150 ease-out hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring";

// The current Experiment comes from the URL, so it is read inside Suspense and the shell stays shared.
function CurrentList({ experiments }: Props) {
	return <List current={useSelectedLayoutSegment()} experiments={experiments} />;
}

function List({ experiments, current }: Props & { current: string | null }) {
	const visitor = useVisitor();

	if (experiments.length === 0) {
		return <p className="text-muted-foreground text-sm">No Experiment has these Tags yet.</p>;
	}

	return (
		<ol className="space-y-1">
			{experiments.map((e) => (
				<li key={e.slug}>
					<Link
						aria-current={e.slug === current ? "page" : undefined}
						className={cn(
							"block rounded-xl px-3 py-2 text-sm outline-none transition-colors duration-150 ease-out hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring",
							"aria-[current=page]:bg-secondary aria-[current=page]:font-semibold",
						)}
						href={e.path}
					>
						<span className="flex items-start gap-2">
							<span className="flex-1">{e.title}</span>
							{visitor.bookmarks.includes(e.slug) && (
								<BookmarkIcon
									aria-label="Bookmarked"
									className="mt-0.5 size-3.5 shrink-0 fill-current"
									role="img"
								/>
							)}
						</span>
						<span className="flex gap-2 font-mono text-muted-foreground text-xs">
							<span className="flex-1">
								<time dateTime={e.published}>{e.published}</time> · {e.tags.join(", ")}
							</span>
							<Progress experiment={e} visitor={visitor} />
						</span>
					</Link>
				</li>
			))}
		</ol>
	);
}

/** The highest Step reached, or only whether it is Finished when there are no Steps to count. */
function Progress({ experiment: e, visitor }: { experiment: ExperimentLink; visitor: Visitor }) {
	const reached = visitor.progress[e.slug];

	if (!reached) {
		return null;
	}

	if (e.steps.length === 0) {
		return isFinished(visitor, e) ? <span data-progress={e.slug}>Finished</span> : null;
	}

	return (
		<span data-progress={e.slug}>
			<span className="sr-only">Progress: Step </span>
			{Math.min(reached, e.steps.length)}/{e.steps.length}
		</span>
	);
}
