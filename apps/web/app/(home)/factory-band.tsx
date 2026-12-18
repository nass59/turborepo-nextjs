import { ArrowRight, Check, Stamp } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { join } from "node:path";
import { siteConfig } from "@/config/site";
import { listExperiments } from "@/lib/experiments";
import { STOPS, type StopId, when } from "@/lib/factory";
import { readLibrary } from "@/lib/factory-library";
import { type Brand, Logo } from "./brand-logo";
import { FactoryWindow } from "./factory-window";
import { PlayInView } from "./play-in-view";

/** Who runs each Stop of the line a Source travels; `you` marks a Gate. Retest and Report are off the line. */
const BY: Partial<Record<StopId, Brand | "you">> = {
	intake: "github",
	triage: "claude",
	confirm: "you",
	draft: "claude",
	ci: "github-actions",
	merge: "you",
	ship: "vercel",
};

const LINE = STOPS.flatMap((stop) => {
	const by = BY[stop.id];

	return by
		? [{ id: stop.id, name: stop.kind === "gate" ? "Gate" : stop.name, when: when(stop), by }]
		: [];
});

/**
 * The Factory, shown off: a full-width band with the floor itself, the line a Source travels and
 * four cards on what it does. Every fact comes from lib/factory.ts or the registry.
 */
export function FactoryBand() {
	const experiments = listExperiments();
	const testedOn = [
		...new Set(experiments.flatMap((e) => Object.entries(e.testedOn).map(([n, v]) => `${n}@${v}`))),
	].sort();

	return (
		<section
			aria-labelledby="factory-title"
			className="relative overflow-hidden bg-[#161612] py-24 md:py-32"
		>
			<div
				aria-hidden
				className="pointer-events-none absolute inset-x-0 top-0 h-[40rem] bg-[radial-gradient(ellipse_at_top,color-mix(in_oklab,var(--color-primary)_28%,transparent),transparent_65%)]"
			/>
			<div className="dark relative mx-auto flex max-w-6xl flex-col items-center gap-6 px-4 text-center text-foreground md:px-6">
				<p className="font-mono text-primary text-sm uppercase tracking-[0.2em]">
					The Software Factory
				</p>
				<h2
					className="max-w-[18ch] text-balance font-semibold text-5xl leading-[1.02] tracking-[-0.04em] md:text-7xl"
					id="factory-title"
				>
					Oh, and by the way: this site builds itself.
				</h2>
				<p className="max-w-2xl text-pretty text-foreground/70 text-lg">
					Every morning, agents read the release feeds, draft an Experiment for what's worth trying
					and retest the {experiments.length} already live. A human stamps each one twice: nothing
					ships without that.
				</p>
			</div>

			<div className="relative mt-14 w-full px-2 md:px-4">
				<FactoryWindow
					experiments={experiments.length}
					legend={false}
					overview
					library={readLibrary(
						join(process.cwd(), "../.."),
						`${siteConfig.links.github}/blob/main`,
					)}
				/>
			</div>

			<div className="dark relative mx-auto mt-24 flex max-w-6xl flex-col gap-10 px-4 text-foreground md:px-6">
				<h3 className="font-semibold text-3xl tracking-tight md:text-4xl">
					One Source, down the line
				</h3>
				<PlayInView className="home-line group relative">
					<div
						aria-hidden
						className="home-belt absolute inset-x-[7%] top-8 hidden h-px bg-foreground/25 lg:block"
					>
						<span className="home-crate absolute -top-1.5 left-0 size-3 rounded-[3px] bg-primary shadow-[0_0_16px_var(--color-primary)]" />
					</div>
					<ol className="relative grid gap-3 lg:grid-cols-7 lg:gap-2">
						{LINE.map((stop) => (
							<li key={stop.id}>
								<Link
									className="home-lift flex items-center gap-4 rounded-2xl p-2 text-foreground no-underline outline-none focus-visible:ring-2 focus-visible:ring-primary lg:flex-col lg:text-center"
									href={`/factory#${stop.id}`}
								>
									{stop.by === "you" ? (
										<span className="grid size-[44px] shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground shadow-[0_0_24px_color-mix(in_oklab,var(--color-primary)_45%,transparent)]">
											<Stamp aria-hidden className="size-5" />
										</span>
									) : (
										<Logo brand={stop.by} />
									)}
									<span className="flex flex-col">
										<span className="font-semibold">{stop.name}</span>
										<span className="font-mono text-foreground/60 text-xs">{stop.when}</span>
									</span>
								</Link>
							</li>
						))}
					</ol>
				</PlayInView>

				<div className="grid gap-4 md:grid-cols-2">
					<Feature
						text="Intake checks the official feeds every morning and opens one issue per new Source, before you've had your coffee."
						title="Reads the releases before you do"
					>
						<FanIn />
					</Feature>
					<Feature
						text="Triage proposes, Draft writes the Experiment and records its Trace with Claude. Two Gates wait for a human: one before the draft, one before the merge."
						title="Claude drafts, a human decides"
					>
						<div className="flex items-center gap-3">
							<Logo brand="claude" size={36} />
							<Flow />
							<Gate label="Confirm" />
							<Flow />
							<Gate label="Merge" />
						</div>
					</Feature>
					<Feature
						text="At 05:00 UTC, Retest moves the frameworks within their ranges and runs every Experiment again. Today they pass on the versions above."
						title="Retested every morning"
					>
						<ul className="grid gap-2 font-mono text-sm">
							{testedOn.map((version, i) => (
								<li
									className="home-tick flex items-center gap-2"
									key={version}
									style={
										// as: CSSProperties has no custom properties; --i is a plain number the CSS reads.
										{ "--i": i } as React.CSSProperties
									}
								>
									<span className="grid size-5 place-items-center rounded-full bg-primary text-primary-foreground">
										<Check aria-hidden className="size-3.5" />
									</span>
									{version}
								</li>
							))}
						</ul>
					</Feature>
					<Feature
						text="CI runs the lint, the types, the tests and a browser check of every Step on each pull request; Vercel puts every merge on the site."
						title="Shipped on every merge"
					>
						<div className="flex items-center gap-3">
							<Logo brand="github-actions" size={36} />
							<Flow />
							<Logo brand="turborepo" size={36} />
							<Flow />
							<Logo brand="vercel" size={36} />
						</div>
					</Feature>
				</div>

				<div className="flex flex-col items-center gap-6 pt-6">
					<Link
						className="home-press flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground no-underline outline-none focus-visible:ring-2 focus-visible:ring-foreground"
						href="/factory"
					>
						Walk the Factory floor
						<ArrowRight aria-hidden className="size-4" />
					</Link>
					<p className="text-foreground/50 text-xs">
						Product names and logos are trademarks of their owners.
					</p>
				</div>
			</div>
		</section>
	);
}

function Feature({ title, text, children }: { title: string; text: string; children: ReactNode }) {
	return (
		<PlayInView className="home-card group flex flex-col gap-6 rounded-3xl border border-foreground/15 bg-foreground/[0.04] p-7">
			<div className="flex min-h-28 items-center">{children}</div>
			<div className="flex flex-col gap-2">
				<h4 className="font-semibold text-xl">{title}</h4>
				<p className="text-foreground/70">{text}</p>
			</div>
		</PlayInView>
	);
}

/** A short line with a pulse running along it. */
function Flow() {
	return (
		<span aria-hidden className="home-flow relative h-px min-w-8 flex-1 bg-foreground/25">
			<span className="absolute -top-[3px] left-0 size-[7px] rounded-full bg-primary" />
		</span>
	);
}

function Gate({ label }: { label: string }) {
	return (
		<span className="flex flex-col items-center gap-1">
			<span className="grid size-[52px] place-items-center rounded-xl bg-primary text-primary-foreground">
				<Stamp aria-hidden className="size-5" />
			</span>
			<span className="font-mono text-foreground/60 text-xs">{label}</span>
		</span>
	);
}

/** The release feeds, fanning into one GitHub issue. */
function FanIn() {
	const sources: Brand[] = ["nextjs", "react", "turborepo", "vercel"];

	return (
		<div className="flex w-full items-center gap-3">
			<div className="grid grid-cols-2 gap-2">
				{sources.map((b) => (
					<Logo brand={b} key={b} />
				))}
			</div>
			<Flow />
			<Logo brand="github" size={36} />
		</div>
	);
}
