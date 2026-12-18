import { cacheLife } from "next/cache";
import Link from "next/link";
import type { CSSProperties } from "react";
import { Card } from "@/components/experiment-cards";
import { getExperiment, listExperimentLinks } from "@/lib/experiments";
import { listTags, pickNew, shippedLabel } from "@/lib/navigation";
import { type Brand, Logo } from "./brand-logo";
import { CaughtUpPill, StackTally } from "./caught-up";
import { FactoryBand } from "./factory-band";
import { LiveWindow } from "./live-window";
import "./home.css";

/** The real logo for each Tag; a Tag without one shows its name alone. */
const TAG_BRAND: Record<string, Brand | undefined> = {
	ai: "vercel-ai-sdk",
	nextjs: "nextjs",
	turborepo: "turborepo",
	vercel: "vercel",
};

// as: CSSProperties has no custom properties; --i is a plain number the CSS reads.
const stagger = (i: number) => ({ "--i": i }) as CSSProperties;

/**
 * `/`: the landing page. New is judged against today, so the page is cached for a day and then
 * rebuilt, staying static in between.
 */
export default async function Page() {
	"use cache";
	cacheLife("days");

	const experiments = listExperimentLinks();
	const picks = pickNew(experiments, new Date());
	const newest = picks[0] && getExperiment(picks[0].experiment.slug);
	const fresh = picks
		.filter((p) => p.isNew)
		.map(({ experiment: e }) => ({ slug: e.slug, steps: e.steps }));

	return (
		<div className="flex w-full flex-col">
			<section className="relative flex flex-col items-center gap-6 overflow-hidden px-4 pt-14 text-center md:pt-20">
				<div
					aria-hidden
					className="pointer-events-none absolute inset-x-0 top-1/3 -z-10 h-[60rem] bg-[radial-gradient(ellipse_at_center,color-mix(in_oklab,var(--color-primary)_22%,transparent),transparent_60%)]"
				/>
				{fresh.length > 0 && <CaughtUpPill fresh={fresh} />}
				<h1
					className="home-enter max-w-[22ch] text-balance font-semibold text-4xl leading-[1.05] tracking-[-0.03em] md:text-6xl"
					style={stagger(0)}
				>
					What's new in Next.js, Turborepo, React and AI, as demos you can run
				</h1>
				<p
					className="home-enter max-w-2xl text-pretty text-lg text-muted-foreground"
					style={stagger(1)}
				>
					Too many changelogs, docs and posts to follow? Each Experiment turns one feature into real
					code you step through in a few minutes: how it works, what it's for, how to use it and
					when.
				</p>
				<div className="home-enter flex flex-wrap justify-center gap-3" style={stagger(2)}>
					<Link
						className="home-press rounded-full bg-foreground px-6 py-3 font-medium text-background no-underline outline-none focus-visible:ring-2 focus-visible:ring-ring"
						href="/experiments"
					>
						See all Experiments
					</Link>
				</div>
				{newest && (
					<div
						className="home-enter mt-6 w-full max-w-6xl text-left [mask-image:linear-gradient(to_bottom,black_82%,transparent)] focus-within:[mask-image:none]"
						style={stagger(3)}
					>
						<LiveWindow
							slug={newest.slug}
							steps={newest.steps}
							title={newest.experiment.title}
							trace={newest.trace}
							Visualization={newest.Visualization}
							vocabulary={newest.experiment.vocabulary}
						/>
					</div>
				)}
			</section>

			<div className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-4 py-16 md:px-6">
				<section aria-labelledby="new-title" className="flex flex-col gap-4">
					<h2 className="font-semibold text-xl" id="new-title">
						New
					</h2>
					<ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
						{picks.map(({ experiment, isNew }) => (
							<li key={experiment.slug}>
								<Card
									badge={
										isNew ? (
											<span className="rounded-full bg-primary px-2 font-semibold text-primary-foreground">
												New
											</span>
										) : (
											// The month alone: the release would repeat the Tag beside it.
											<span className="ml-auto">
												{shippedLabel({ date: experiment.shipped.date })}
											</span>
										)
									}
									experiment={experiment}
								/>
							</li>
						))}
					</ul>
				</section>

				<section aria-labelledby="stacks-title" className="flex flex-col gap-4">
					<h2 className="font-semibold text-xl" id="stacks-title">
						Explore by stack
					</h2>
					<ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
						{listTags(experiments).map((tag) => {
							// ponytail: O(tags × experiments), a handful each; group once in a Map if the registry grows large.
							const tagged = experiments
								.filter((e) => e.tags.includes(tag))
								.map((e) => ({ slug: e.slug, steps: e.steps }));
							const count = tagged.length;

							return (
								<li key={tag}>
									<Link
										className="home-card flex h-full flex-col gap-6 rounded-2xl border bg-card p-5 no-underline outline-none hover:border-foreground/40 focus-visible:ring-2 focus-visible:ring-ring"
										href={`/experiments?tag=${encodeURIComponent(tag)}`}
									>
										{TAG_BRAND[tag] && (
											<span className="self-start">
												<Logo brand={TAG_BRAND[tag]} size={tag === "ai" ? 14 : 28} />
											</span>
										)}
										<span className="flex flex-col gap-1">
											<span className="font-mono font-semibold">{tag}</span>
											<span className="text-muted-foreground text-sm">
												{count} {count === 1 ? "Experiment" : "Experiments"}
											</span>
											<StackTally experiments={tagged} />
										</span>
									</Link>
								</li>
							);
						})}
					</ul>
				</section>
			</div>
			<FactoryBand />
		</div>
	);
}
