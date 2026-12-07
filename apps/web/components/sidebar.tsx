"use client";

import { Toggle, ToggleGroup } from "@ui-sdk/react/toggle";
import { cn } from "@workspace/design-system/lib/utils";
import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { Suspense, useState } from "react";
import { type ExperimentLink, filterByTags, listTags } from "@/lib/navigation";

type Props = { experiments: ExperimentLink[] };

export function Sidebar({ experiments }: Props) {
	const [tags, setTags] = useState<string[]>([]);
	const shown = filterByTags(experiments, tags);

	return (
		<nav
			aria-label="Experiments"
			className="sticky top-14 hidden h-[calc(100dvh-3.5rem)] w-64 shrink-0 flex-col gap-5 overflow-y-auto border-r px-4 py-6 lg:flex"
		>
			<ToggleGroup
				aria-label="Filter by Tag"
				className="flex flex-wrap gap-1.5"
				multiple
				onValueChange={setTags}
				value={tags}
			>
				{listTags(experiments).map((tag) => (
					<Toggle
						className="rounded-full border bg-background px-2.5 py-0.5 font-semibold text-muted-foreground text-xs transition-colors duration-150 ease-out outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-pressed:border-foreground data-pressed:bg-foreground data-pressed:text-background"
						key={tag}
						value={tag}
					>
						{tag}
					</Toggle>
				))}
			</ToggleGroup>
			<Suspense fallback={<List current={null} experiments={shown} />}>
				<CurrentList experiments={shown} />
			</Suspense>
		</nav>
	);
}

// The current Experiment comes from the URL, so it is read inside Suspense and the shell stays shared.
function CurrentList({ experiments }: Props) {
	return <List current={useSelectedLayoutSegment()} experiments={experiments} />;
}

function List({ experiments, current }: Props & { current: string | null }) {
	if (experiments.length === 0)
		return <p className="text-muted-foreground text-sm">No Experiment has these Tags yet.</p>;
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
						href={`/${e.slug}/1`}
					>
						<span className="block">{e.title}</span>
						<span className="font-mono text-muted-foreground text-xs">
							<time dateTime={e.published}>{e.published}</time> · {e.tags.join(", ")}
						</span>
					</Link>
				</li>
			))}
		</ol>
	);
}
