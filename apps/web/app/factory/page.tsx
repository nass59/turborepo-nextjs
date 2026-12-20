import { type FloorState, floorState } from "@workspace/factory-report";
import type { Metadata } from "next";
import { Suspense } from "react";
import { siteConfig } from "@/config/site";
import { listExperiments } from "@/lib/experiments";
import { roomNo, STOPS, when } from "@/lib/factory";
import { loadFloor } from "@/lib/factory-floor";
import { FactoryScene } from "./scene";

export const metadata: Metadata = {
	title: "Software Factory",
	description:
		"The Factory: the scheduled Stations that turn a framework release into an Experiment, and the two Gates where a human decides.",
};

/** The two storerooms on the floor: they hold things, they run nothing. */
const ROOMS_WITHOUT_STATION = [
	{
		href: "#main",
		name: "main",
		does: "The repo's main branch: every merged Experiment lands here, and Vercel deploys it.",
	},
	{
		href: "#skills",
		name: "Library",
		does: "What the agents read before acting: skills, rules, context and your lessons.",
	},
];

/** The scene with what waits now, read from GitHub on the server and cached: the static shell streams it in. */
async function LiveFloor({ experiments }: { experiments: number }) {
	const floor = await loadFloor();

	if (!floor) {
		return (
			<Floor experiments={experiments} floor={null} note="Live counts unavailable right now." />
		);
	}

	// The facts are true as of their fetch, not of this render: count "today" from then.
	const fetchedAt = new Date(floor.fetchedAt);

	return (
		<Floor
			experiments={experiments}
			floor={floorState(floor.facts, fetchedAt)}
			note={`Updated ${floor.fetchedAt.slice(11, 16)} UTC`}
		/>
	);
}

function Floor({
	experiments,
	floor,
	note = "",
}: {
	experiments: number;
	floor: FloorState | null;
	note?: string;
}) {
	return (
		<div className="space-y-2">
			{/* Always rendered, empty while loading, so the scene doesn't jump when the note arrives. */}
			<p className="min-h-4 font-mono text-muted-foreground text-xs">{note}</p>
			<div className="rounded-[2rem] border bg-canvas p-3 md:p-4">
				<FactoryScene experiments={experiments} floor={floor} />
			</div>
		</div>
	);
}

/** The Factory, drawn: every Station and Gate a Source passes on its way to becoming an Experiment. */
export default function Page() {
	return (
		<div className="flex w-full flex-col gap-8 p-4 md:p-6">
			<header className="max-w-2xl space-y-3">
				<h1 className="font-semibold text-3xl tracking-tight">Software Factory</h1>
				<p className="text-muted-foreground">
					How this site builds itself: each morning, Stations read the framework releases, pick what
					is fun to try and draft an Experiment for it. A human stamps the crate twice: nothing
					reaches the site without that.
				</p>
			</header>
			<Suspense fallback={<Floor experiments={listExperiments().length} floor={null} />}>
				<LiveFloor experiments={listExperiments().length} />
			</Suspense>
			<section aria-labelledby="stations" className="max-w-2xl space-y-3">
				<h2 className="font-semibold text-xl" id="stations">
					Station by Station
				</h2>
				<ol className="space-y-3">
					{STOPS.map((s) => {
						const no = roomNo(s.id);

						return (
							<li className="grid gap-0.5" key={s.id}>
								<span className="flex flex-wrap items-baseline gap-x-2">
									<a
										className="flex items-baseline gap-2 font-semibold underline-offset-2 hover:underline"
										href={`#${s.id}`}
									>
										{no ? (
											<span className="font-mono text-xs" style={{ color: `var(--fx-room-${no})` }}>
												{no}
											</span>
										) : (
											<span aria-hidden className="font-mono text-muted-foreground text-xs">
												··
											</span>
										)}
										{s.name}
									</a>
									<span className="font-mono text-muted-foreground text-xs">{when(s)}</span>
									{s.job && (
										<a
											className="font-mono text-muted-foreground text-xs underline-offset-2 hover:underline"
											href={`${siteConfig.links.github}/blob/main/.github/workflows/${s.job}`}
										>
											{s.job}
										</a>
									)}
								</span>
								<span className="text-muted-foreground text-sm">{s.does}</span>
							</li>
						);
					})}
					{ROOMS_WITHOUT_STATION.map((r) => (
						<li className="grid gap-0.5" key={r.href}>
							<a
								className="flex items-baseline gap-2 font-semibold underline-offset-2 hover:underline"
								href={r.href}
							>
								<span aria-hidden className="font-mono text-muted-foreground text-xs">
									··
								</span>
								{r.name}
							</a>
							<span className="text-muted-foreground text-sm">{r.does}</span>
						</li>
					))}
				</ol>
			</section>
		</div>
	);
}
