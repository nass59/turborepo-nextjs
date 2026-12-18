"use client";

import type {
	Level,
	Prediction,
	ResolvedStep,
	Shipped,
	Source,
	Takeaway as TakeawayLines,
	Trace,
	VisualizationProps,
	Vocabulary,
} from "@workspace/trace";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@ui-sdk/react/tabs";
import { Toggle } from "@ui-sdk/react/toggle";
import { Button, buttonVariants } from "@workspace/design-system/components/ui/button";
import { Kbd } from "@workspace/design-system/components/ui/kbd";
import { cn } from "@workspace/design-system/lib/utils";
import {
	ArrowLeft,
	ArrowRight,
	ArrowUpRight,
	History,
	Bookmark,
	Check,
	Lightbulb,
	MessagesSquare,
	Play,
	RotateCcw,
	X,
} from "lucide-react";
import { track } from "@vercel/analytics";
import Link from "next/link";
import { useRouter, useSelectedLayoutSegment } from "next/navigation";
import { type ComponentType, type ReactNode, useEffect, useRef, useState } from "react";
import { Inline } from "@/components/inline";
import { siteConfig } from "@/config/site";
import { shippedLabel } from "@/lib/navigation";
import { reachStep, toggleBookmark, updateVisitor, useVisitor } from "@/lib/visitor";
import { type LiveRun, useLiveRun } from "./use-live-run";
import { useStepKeys } from "./use-step-keys";

type Props = {
	slug: string;
	title: string;
	intro: string;
	steps: ResolvedStep[];
	trace: Trace;
	vocabulary: Vocabulary;
	/** The event type that starts a run, if the Trace holds several: a live Run's Steps are timed by it. */
	runStart?: string;
	/** Highlighted lines of the Demo code: each token with its light and dark colors. */
	code: { text: string; style?: Record<string, string> }[][];
	codePath: string;
	testedOn: Record<string, string>;
	tags: string[];
	level: Level;
	/** "Before you start", with the Experiment to play first, if it names one. */
	prerequisite?: { text: string; playFirst?: { slug: string; title: string } };
	shipped: Shipped;
	sources: Source[];
	/** Shown under the last Step: when to use what it shows, and what to use instead. */
	takeaway: TakeawayLines;
	/** Offered in place of Next on the last Step. */
	nextExperiment?: { slug: string; title: string };
	/** A Live Experiment offers "Run live"; its Run endpoint is /api/run/<slug>. */
	live: boolean;
	Visualization: ComponentType<VisualizationProps>;
	children: ReactNode;
};

const runLabel = {
	idle: "Run live",
	failed: "Run live",
	replay: "Run live",
	running: "Running…",
	done: "Run again",
};

export function ExperimentView(props: Props) {
	const { slug, title, intro, vocabulary, code, codePath, testedOn, tags, shipped, sources, live } =
		props;
	const { level, prerequisite, takeaway, nextExperiment } = props;
	const router = useRouter();
	const n = Number(useSelectedLayoutSegment() ?? 1);
	const { run, start, toggleShown } = useLiveRun(slug, props.steps, vocabulary, props.runStart);
	const showingRun = run.status === "done" && run.shown;
	const { trace, steps } = showingRun ? run : props;
	const step = steps[n - 1] ?? steps[0];
	const href = (to: number) => `/${slug}/${to}`;
	// CONTEXT.md: Prediction. Kept while the visitor stays on this Experiment, never stored.
	const [guess, setGuess] = useState<string>();

	useStepKeys(n, steps.length, (to) => router.push(href(to)));

	useEffect(() => {
		updateVisitor((visitor) => reachStep(visitor, slug, n));

		if (n === steps.length) {
			track("last-step-reached", { slug });
		}
	}, [slug, n, steps.length]);

	const bookmarked = useVisitor().bookmarks.includes(slug);

	// Keep the Step's highlighted lines in view inside the code box, without scrolling the page.
	const codeBox = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const box = codeBox.current;
		const line = box?.querySelector<HTMLElement>("[data-highlighted]");

		if (box && line) {
			box.scrollTop = line.offsetTop - box.clientHeight / 4;
		}
	}, [n, showingRun]);

	if (!step) {
		return null;
	}

	const highlighted = new Set(step.lines);
	const next = steps[n];

	return (
		<div className="flex flex-1 flex-col max-lg:pb-20 lg:h-[calc(100dvh-3.5rem)] lg:flex-none lg:flex-row lg:overflow-hidden">
			<div className="flex min-w-0 flex-1 flex-col gap-3 p-4 md:p-6">
				<p className="text-muted-foreground text-sm">
					Experiments <span aria-hidden>/</span> {tags[0]} <span aria-hidden>/</span>{" "}
					<span className="font-medium text-foreground max-lg:mt-1 max-lg:block max-lg:font-bold max-lg:text-2xl max-lg:tracking-[-0.02em]">
						{title}
					</span>
				</p>
				{/* On a phone the side panel sits below the scene: the Step's text comes up here instead. */}
				<StepText
					className="lg:hidden"
					id="step-title-top"
					guess={{ value: guess, set: setGuess }}
					n={n}
					reveal={steps[n - 2]?.predict}
					step={step}
					total={steps.length}
				/>
				<section
					aria-label="Visualization"
					className="flex min-h-[30rem] flex-1 flex-col overflow-hidden rounded-[2rem] border bg-card shadow-sm"
				>
					<div className="flex min-h-14 flex-wrap items-center justify-between gap-3 border-b px-5 py-2.5">
						<p
							aria-live="polite"
							className="flex items-center gap-2 font-mono text-xs"
							data-trace={traceShown(run.status, showingRun)}
						>
							<TraceLabel
								lastT={trace.events.at(-1)?.t ?? 0}
								replayReason={run.status === "replay" ? run.reason : undefined}
								shown={traceShown(run.status, showingRun)}
							/>
							{run.status === "failed" && (
								<span className="text-destructive">Run failed: {run.error}</span>
							)}
						</p>
						{/* A Recorded Experiment offers no Run: it says which versions its Reference Trace was recorded on. */}
						{!live && (
							<p
								className="rounded-full bg-secondary px-3 py-1 font-mono text-xs max-sm:hidden"
								data-recorded
							>
								recorded on{" "}
								{Object.entries(testedOn)
									.map(([name, version]) => `${name}@${version}`)
									.join(", ")}
							</p>
						)}
						{live && (
							<div className="flex gap-2">
								{run.status === "done" && (
									<Button onClick={toggleShown} size="sm" variant="secondary">
										{run.shown ? "Show Reference Trace" : "Show your Run"}
									</Button>
								)}
								<Button disabled={run.status === "running"} onClick={start} size="sm">
									{run.status === "done" ? (
										<RotateCcw aria-hidden data-icon="inline-start" />
									) : (
										<Play aria-hidden data-icon="inline-start" />
									)}
									{runLabel[run.status]}
								</Button>
							</div>
						)}
					</div>
					<div
						className="flex flex-1 items-center-safe justify-center-safe overflow-auto bg-[radial-gradient(var(--color-dots)_1px,transparent_1px)] bg-canvas bg-size-[24px_24px] p-3 md:p-4"
						data-scene
					>
						<props.Visualization step={step} trace={trace} vocabulary={vocabulary} />
					</div>
					<nav aria-label="Steps" className="border-t px-4 pt-3 pb-4 md:px-6">
						<div className="mb-2 flex items-center justify-between gap-3 text-xs">
							<span className="font-mono font-medium text-muted-foreground uppercase tracking-widest">
								In this Experiment
							</span>
							<span className="flex items-center gap-1 text-muted-foreground">
								<Kbd>←</Kbd>
								<Kbd>→</Kbd>
								<span className="ml-1">to step</span>
								<span className="ml-2 font-mono text-foreground">
									Step {n} of {steps.length}
								</span>
								<span className="sr-only">Use the arrow keys to move between Steps</span>
							</span>
						</div>
						<ol className="flex">
							{steps.map((s, i) => (
								<li className="relative flex min-w-0 flex-1 flex-col items-center" key={s.title}>
									{i > 0 && (
										<span
											aria-hidden
											className={`absolute top-3.5 right-1/2 h-0.5 w-full -translate-y-1/2 transition-colors duration-200 ${i < n ? "bg-foreground" : "bg-border"}`}
										/>
									)}
									<Link
										aria-current={i + 1 === n ? "step" : undefined}
										className="group relative z-10 flex w-full min-w-0 flex-col items-center gap-1.5 rounded-lg px-1 no-underline outline-none focus-visible:ring-2 focus-visible:ring-ring"
										href={href(i + 1)}
									>
										<span
											className={`grid size-7 place-items-center rounded-full border-2 font-mono font-semibold text-xs transition-[background-color,border-color,color,box-shadow] duration-200 ease-out group-aria-[current=step]:border-foreground group-aria-[current=step]:bg-primary group-aria-[current=step]:text-primary-foreground group-aria-[current=step]:shadow-[0_0_14px_rgb(249_245_6/0.6)] ${i < n ? "border-foreground bg-card" : "border-border bg-card text-muted-foreground group-hover:border-muted-foreground"}`}
										>
											{i + 1}
										</span>
										<span className="hidden w-full truncate text-center text-muted-foreground text-xs group-aria-[current=step]:font-semibold group-aria-[current=step]:text-foreground sm:block">
											{s.title}
										</span>
										<span className="sr-only sm:hidden">{s.title}</span>
									</Link>
								</li>
							))}
						</ol>
					</nav>
				</section>
			</div>

			<aside className="flex min-h-0 flex-col border-t bg-background lg:w-[24rem] lg:shrink-0 lg:border-t-0 lg:border-l 2xl:w-[30rem]">
				<div className="min-h-0 flex-1 space-y-5 p-6 lg:overflow-y-auto">
					<header className="space-y-3">
						<div className="flex items-start justify-between gap-3">
							<h1 className="font-bold text-3xl tracking-[-0.02em]">{title}</h1>
							<div className="flex shrink-0 gap-1">
								<Toggle
									aria-label="Bookmark"
									className={cn(buttonVariants({ size: "icon", variant: "secondary" }), "group")}
									onPressedChange={() => updateVisitor((visitor) => toggleBookmark(visitor, slug))}
									pressed={bookmarked}
								>
									<Bookmark aria-hidden className="group-data-pressed:fill-current" />
								</Toggle>
								<a
									aria-label="Discuss on GitHub"
									className={buttonVariants({ size: "icon", variant: "secondary" })}
									href={`${siteConfig.links.discussions}?discussions_q=${encodeURIComponent(`"${title}"`)}`}
									rel="noreferrer"
									target="_blank"
								>
									<MessagesSquare aria-hidden />
								</a>
							</div>
						</div>
						<ul aria-label="Tags" className="flex flex-wrap gap-2">
							{/* Outlined, not filled: the Level says who it's for, it isn't a Tag to filter by. */}
							<li className="rounded-full border px-3 py-1 font-semibold text-xs">{level}</li>
							{tags.map((tag) => (
								<li className="rounded-full bg-secondary px-3 py-1 font-semibold text-xs" key={tag}>
									{tag}
								</li>
							))}
							{Object.entries(testedOn).map(([name, version]) => (
								<li
									className="rounded-full bg-secondary px-3 py-1 font-mono text-muted-foreground text-xs"
									key={name}
								>
									Tested on {name}@{version}
								</li>
							))}
						</ul>
						<p className="text-muted-foreground text-sm leading-relaxed">
							<Inline text={intro} />
						</p>
					</header>

					<Tabs defaultValue="step">
						<TabsList aria-label="Experiment" className="flex gap-6 border-b">
							<TabsTab className={tab} value="step">
								Step
							</TabsTab>
							<TabsTab className={tab} value="about">
								About
							</TabsTab>
						</TabsList>

						<TabsPanel className="space-y-5 pt-5 outline-none" value="step">
							<StepText
								className="max-lg:hidden"
								id="step-title"
								guess={{ value: guess, set: setGuess }}
								n={n}
								reveal={steps[n - 2]?.predict}
								step={step}
								total={steps.length}
							/>
							{!next && <Takeaway takeaway={takeaway} />}

							<section
								aria-label={`Code: ${codePath}`}
								className="overflow-hidden rounded-2xl border bg-[#f6f8fa] dark:bg-[#0d1117]"
							>
								<p className="border-b bg-secondary px-4 py-2 font-mono font-medium text-muted-foreground text-xs dark:bg-[#161b22]">
									{codePath}
								</p>
								<div className="relative max-h-80 overflow-auto" ref={codeBox}>
									{/* On a phone, long lines wrap instead of scrolling sideways. */}
									<pre className="w-max min-w-full py-3 font-mono text-xs leading-6 max-sm:w-full">
										{code.map((line, i) => {
											const on = highlighted.has(i + 1);
											const dim = highlighted.size > 0 && !on;

											return (
												<div
													className={`flex border-l-2 pr-4 pl-3 transition-[background-color,border-color] duration-200 ease-out ${on ? "border-primary bg-primary/15 dark:bg-primary/10" : "border-transparent"}`}
													data-highlighted={on || undefined}
													key={`${i + 1}`}
												>
													<span
														aria-hidden
														className="w-7 shrink-0 select-none text-muted-foreground"
													>
														{i + 1}
													</span>
													<code
														className={`rounded-none bg-transparent p-0 transition-opacity duration-200 ease-out [font-size:inherit] max-sm:whitespace-pre-wrap max-sm:[overflow-wrap:anywhere] ${dim ? "opacity-60" : ""}`}
													>
														{line.length === 0
															? " "
															: line.map((token, j) => (
																	<span
																		className="text-(--shiki-light) dark:text-(--shiki-dark)"
																		key={`${i}-${j}`}
																		style={token.style}
																	>
																		{token.text}
																	</span>
																))}
													</code>
												</div>
											);
										})}
									</pre>
								</div>
							</section>

							{step.predict && (
								<Ask guess={{ value: guess, set: setGuess }} prediction={step.predict} />
							)}
							{step.docs?.length ? <Docs docs={step.docs} /> : null}
						</TabsPanel>

						<TabsPanel className="space-y-5 pt-5 text-sm outline-none" value="about">
							{prerequisite && (
								<section className="space-y-2">
									<h2 className="font-semibold text-muted-foreground text-xs uppercase tracking-widest">
										Before you start
									</h2>
									<p className="leading-relaxed">
										<Inline text={prerequisite.text} />
										{prerequisite.playFirst && (
											<>
												{" "}
												Play{" "}
												<Link
													className="font-medium underline decoration-primary decoration-2 underline-offset-4 hover:decoration-foreground"
													href={`/${prerequisite.playFirst.slug}/1`}
												>
													{prerequisite.playFirst.title}
												</Link>{" "}
												first.
											</>
										)}
									</p>
								</section>
							)}
							<section className="space-y-2">
								<h2 className="font-semibold text-muted-foreground text-xs uppercase tracking-widest">
									Shipped
								</h2>
								<p>
									<time dateTime={shipped.date}>{shippedLabel(shipped)}</time>
								</p>
							</section>
							<section className="space-y-2">
								<h2 className="font-semibold text-muted-foreground text-xs uppercase tracking-widest">
									Sources
								</h2>
								<ul className="space-y-1.5">
									{sources.map((source) => (
										<li key={source.url}>
											<a
												className="font-medium underline decoration-primary decoration-2 underline-offset-4 hover:decoration-foreground"
												href={source.url}
											>
												{source.title}
											</a>
										</li>
									))}
								</ul>
							</section>
							<section className="space-y-2">
								<div className="flex items-center justify-between gap-4">
									<h2 className="font-semibold text-muted-foreground text-xs uppercase tracking-widest">
										Tested on
									</h2>
									{/* Every Retest is a merged PR that rewrites the Reference Trace, so its file history is the trail. */}
									<a
										className={cn(
											buttonVariants({ size: "sm", variant: "outline" }),
											"no-underline",
										)}
										href={`${siteConfig.links.github}/commits/main/experiments/${slug}/reference-trace.json`}
									>
										<History aria-hidden data-icon="inline-start" />
										Retest history
									</a>
								</div>
								<dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5">
									{Object.entries(testedOn).map(([name, version]) => (
										<div className="contents" key={name}>
											<dt>{name}</dt>
											<dd className="font-mono">{version}</dd>
										</div>
									))}
								</dl>
								<p className="text-muted-foreground text-xs">
									Timings are measured on a real run. A fixed wait that plays a slow service, like a
									database, is chosen: the Demo's source marks it{" "}
									<code className="font-mono">// stands in for</code>.
								</p>
							</section>
						</TabsPanel>
					</Tabs>
				</div>

				<div className="sticky bottom-0 z-20 flex gap-2 border-t bg-background/90 p-4 backdrop-blur-md max-lg:fixed max-lg:inset-x-0">
					<StepLink disabled={n === 1} href={href(n - 1)}>
						<ArrowLeft aria-hidden data-icon="inline-start" />
						Back
					</StepLink>
					{next || !nextExperiment ? (
						<StepLink disabled={!next} primary href={href(n + 1)}>
							<span className="truncate">{next ? `Next: ${next.title}` : "Last Step"}</span>
							<ArrowRight aria-hidden data-icon="inline-end" />
						</StepLink>
					) : (
						<StepLink disabled={false} primary href={`/${nextExperiment.slug}/1`}>
							<span className="truncate">Next Experiment: {nextExperiment.title}</span>
							<ArrowRight aria-hidden data-icon="inline-end" />
						</StepLink>
					)}
				</div>
			</aside>
			{props.children}
		</div>
	);
}

/** CONTEXT.md: Takeaway. Under the last Step, each line with the Source that backs it. */
function Takeaway({ takeaway }: { takeaway: TakeawayLines }) {
	const lines = [
		{ label: "Use it when", line: takeaway.useWhen },
		{ label: "Not when", line: takeaway.notWhen },
	];

	return (
		<section aria-labelledby="takeaway-title" className="space-y-3 rounded-2xl border p-4 text-sm">
			<h3
				className="font-mono font-medium text-muted-foreground text-xs uppercase tracking-widest"
				id="takeaway-title"
			>
				Takeaway
			</h3>
			<dl className="space-y-3">
				{lines.map(({ label, line }) => (
					<div key={label}>
						<dt className="font-semibold">{label}</dt>
						<dd className="leading-relaxed">
							<Inline text={line.text} />{" "}
							<a
								className="whitespace-nowrap text-muted-foreground underline underline-offset-4 hover:text-foreground"
								href={line.source.url}
								rel="noreferrer"
								target="_blank"
							>
								{line.source.title}
							</a>
						</dd>
					</div>
				))}
			</dl>
		</section>
	);
}

type Guess = { value?: string; set: (choice?: string) => void };

/**
 * The current Step's number, title, text and key point: in the side panel, or above the scene on a phone.
 * A Prediction asked on the previous Step is answered under the title.
 */
function StepText({
	step,
	n,
	total,
	id,
	className,
	reveal,
	guess,
}: {
	step: ResolvedStep;
	n: number;
	total: number;
	id: string;
	className: string;
	reveal?: Prediction;
	guess: Guess;
}) {
	return (
		<section aria-labelledby={id} className={`space-y-3 ${className}`}>
			<p className="font-mono font-medium text-muted-foreground text-xs uppercase tracking-widest">
				Step {n} / {total}
			</p>
			<h2 className="font-bold text-2xl tracking-[-0.02em]" id={id}>
				{step.title}
			</h2>
			{reveal && <Answer guess={guess.value} prediction={reveal} />}
			<p className="leading-relaxed">
				<Inline text={step.text} />
			</p>
			{step.notice && (
				<div className="flex gap-3 rounded-2xl border border-primary/40 bg-primary/10 p-4 text-sm dark:border-primary/20 dark:bg-primary/5">
					<Lightbulb
						aria-hidden
						className="mt-0.5 size-4 shrink-0 text-[#636100] dark:text-primary"
					/>
					<p>
						<strong className="block font-semibold">Key point</strong>
						<Inline text={step.notice} />
					</p>
				</div>
			)}
		</section>
	);
}

/** CONTEXT.md: Prediction. Optional: Next and the arrow keys work whether or not the visitor picks. */
function Ask({ prediction, guess }: { prediction: Prediction; guess: Guess }) {
	const id = "prediction-title";

	return (
		<section aria-labelledby={id} className="space-y-3 rounded-2xl border p-4 text-sm">
			<h3 className="font-semibold" id={id}>
				Your guess <span className="font-normal text-muted-foreground">(optional)</span>
			</h3>
			<p>
				<Inline text={prediction.question} />
			</p>
			<div className="flex flex-col gap-2">
				{prediction.choices.map((choice) => (
					<Toggle
						className={cn(
							buttonVariants({ variant: "outline" }),
							"group h-auto justify-between whitespace-normal py-2 text-left data-pressed:border-foreground data-pressed:bg-primary data-pressed:text-primary-foreground data-pressed:hover:bg-primary dark:data-pressed:bg-primary dark:data-pressed:hover:bg-primary",
						)}
						key={choice}
						onPressedChange={(pressed) => guess.set(pressed ? choice : undefined)}
						pressed={guess.value === choice}
					>
						{choice}
						<Check aria-hidden className="invisible shrink-0 group-data-pressed:visible" />
					</Toggle>
				))}
			</div>
			<p aria-live="polite" className="text-muted-foreground text-xs">
				{guess.value
					? "The next Step tells you the answer."
					: "Pick one, or go on without guessing."}
			</p>
		</section>
	);
}

/**
 * The previous Step's Prediction, answered: a verdict if the visitor guessed, the answer, and why.
 * The Step's own text then goes deeper.
 */
function Answer({ prediction, guess }: { prediction: Prediction; guess?: string }) {
	const right = guess === prediction.answer;
	let verdict = "The answer";

	if (right) {
		verdict = "You called it";
	} else if (guess) {
		verdict = "Not quite";
	}

	return (
		<section
			aria-label="Prediction answered"
			className={cn(
				"space-y-2 rounded-2xl border p-4 text-sm",
				right && "border-primary bg-primary/10 dark:bg-primary/5",
			)}
		>
			<p className="flex items-center gap-2 font-semibold">
				{right && <Check aria-hidden className="size-4" />}
				{guess && !right && <X aria-hidden className="size-4 text-muted-foreground" />}
				{verdict}
			</p>
			<p className="font-medium text-base leading-snug">{prediction.answer}</p>
			{guess && !right && <p className="text-muted-foreground text-xs">You guessed “{guess}”.</p>}
			<p className="leading-relaxed">
				<Inline text={prediction.why} />
			</p>
		</section>
	);
}

type Shown = "run" | "replay" | "reference";

/** Which Trace the stage shows: the visitor's Run, a Replay in its place, or the Reference Trace. */
function traceShown(status: LiveRun["status"], showingRun: boolean): Shown {
	if (showingRun) {
		return "run";
	}

	return status === "replay" ? "replay" : "reference";
}

/** Says which Trace the stage shows, so a Replay is never mistaken for a live Run. */
function TraceLabel({
	shown,
	lastT,
	replayReason,
}: {
	shown: Shown;
	lastT: number;
	replayReason?: Extract<LiveRun, { status: "replay" }>["reason"];
}) {
	if (shown === "run") {
		return (
			<>
				<span aria-hidden className="size-2 rounded-full bg-emerald-500" />
				<span>Your Run · {lastT} ms, just now</span>
			</>
		);
	}

	if (shown === "replay") {
		return (
			<>
				<span aria-hidden className="size-2 rounded-full bg-amber-500" />
				<span>
					Replay · {replayReason === "quota" ? "live quota reached" : "live Runs unavailable now"},
					showing the Reference Trace
				</span>
			</>
		);
	}

	return (
		<>
			<span aria-hidden className="size-2 rounded-full bg-muted-foreground/50" />
			<span className="text-muted-foreground">
				Reference Trace · recorded when this Experiment was written
			</span>
		</>
	);
}

const tab =
	"-mb-px border-transparent border-b-2 pb-2 font-semibold text-muted-foreground text-sm outline-none transition-colors duration-150 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-selected:border-primary aria-selected:text-foreground";

function StepLink({
	primary,
	disabled,
	href,
	children,
}: {
	primary?: boolean;
	disabled: boolean;
	href: string;
	children: ReactNode;
}) {
	const className = cn(
		buttonVariants({ size: "lg", variant: primary ? "default" : "secondary" }),
		"no-underline",
		primary && "flex-1 justify-between",
	);

	if (disabled) {
		return (
			<span aria-disabled className={`${className} opacity-40`}>
				{children}
			</span>
		);
	}

	return (
		<Link className={className} href={href}>
			{children}
		</Link>
	);
}

/** A Step's "Read more" links: a numbered index, each title with the site it leads to. */
function Docs({ docs }: { docs: Source[] }) {
	const host = (url: string) => new URL(url).hostname.replace(/^www\./, "");

	return (
		<section aria-labelledby="docs-title" className="space-y-1">
			<h2
				className="font-semibold text-muted-foreground text-xs uppercase tracking-widest"
				id="docs-title"
			>
				Docs
			</h2>
			<ol className="divide-y border-y">
				{docs.map((doc, i) => (
					<li key={doc.url}>
						<a
							className="group grid grid-cols-[2rem_1fr_auto] items-baseline gap-2 py-2.5 no-underline"
							href={doc.url}
							rel="noreferrer"
							target="_blank"
						>
							<span className="font-mono text-muted-foreground text-xs tabular-nums">
								{String(i + 1).padStart(2, "0")}
							</span>
							<span>
								<span className="block font-medium text-sm underline decoration-transparent decoration-2 underline-offset-4 transition-colors group-hover:decoration-primary">
									{doc.title}
								</span>
								<span className="font-mono text-[0.6875rem] text-muted-foreground">
									{host(doc.url)}
								</span>
							</span>
							<ArrowUpRight
								aria-hidden
								className="size-4 shrink-0 text-muted-foreground transition-transform duration-150 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground"
							/>
						</a>
					</li>
				))}
			</ol>
		</section>
	);
}
