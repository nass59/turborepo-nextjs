"use client";

import {
	parseTrace,
	type ResolvedStep,
	resolveSteps,
	type Source,
	type Step,
	type Trace,
	type TraceEvent,
	type VisualizationProps,
	type Vocabulary,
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
	Bookmark,
	Lightbulb,
	MessagesSquare,
	Play,
	RotateCcw,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSelectedLayoutSegment } from "next/navigation";
import { type ComponentType, type ReactNode, useEffect, useRef, useState } from "react";
import { siteConfig } from "@/config/site";
import { reachStep, toggleBookmark, updateVisitor, useVisitor } from "@/lib/visitor";

type Props = {
	slug: string;
	title: string;
	intro: string;
	steps: ResolvedStep[];
	trace: Trace;
	vocabulary: Vocabulary;
	/** Highlighted lines of the Demo code: each token with its light and dark colors. */
	code: { text: string; style?: Record<string, string> }[][];
	codePath: string;
	testedOn: Record<string, string>;
	tags: string[];
	sources: Source[];
	/** A Live Experiment offers "Run live"; its Run endpoint is /api/run/<slug>. */
	live: boolean;
	Visualization: ComponentType<VisualizationProps>;
	children: ReactNode;
};

/** Renders `code` spans written between backticks in Step text. */
const Inline = ({ text }: { text: string }) =>
	text.split(/`([^`]+)`/).map((part, i) =>
		i % 2 ? (
			<code className="rounded bg-muted px-1 font-mono text-[0.9em]" key={part + i}>
				{part}
			</code>
		) : (
			part
		),
	);

type LiveRun =
	| { status: "idle" }
	| { status: "running" }
	| { status: "failed"; error: string }
	| { status: "done"; trace: Trace; steps: ResolvedStep[]; shown: boolean };

/** Starts a Run and validates the streamed Trace with the shared contract. Throws if it's broken. */
async function startRun(slug: string, steps: Step[], vocabulary: Vocabulary) {
	const res = await fetch(`/api/run/${slug}`, { cache: "no-store" });

	if (!res.ok) {
		throw new Error(`the Run endpoint returned ${res.status}`);
	}

	const lines = (await res.text()).split("\n").filter(Boolean);
	const trace = parseTrace({ events: lines.map((l) => JSON.parse(l) as TraceEvent) }, vocabulary);

	return { trace, steps: resolveSteps(steps, trace, vocabulary) };
}

export function ExperimentView(props: Props) {
	const { slug, title, intro, vocabulary, code, codePath, testedOn, tags, sources, live } = props;
	const router = useRouter();
	const n = Number(useSelectedLayoutSegment() ?? 1);
	const [run, setRun] = useState<LiveRun>({ status: "idle" });
	const showingRun = run.status === "done" && run.shown;
	const { trace, steps } = showingRun ? run : props;
	const step = steps[n - 1] ?? steps[0];

	const onRun = async () => {
		setRun({ status: "running" });

		try {
			setRun({ status: "done", shown: true, ...(await startRun(slug, props.steps, vocabulary)) });
		} catch (error) {
			setRun({ status: "failed", error: (error as Error).message });
		}
	};

	const href = (to: number) => `/${slug}/${to}`;
	// Where repeated key presses are heading, ahead of the URL catching up.
	const heading = useRef(n);

	useEffect(() => {
		heading.current = n;
		updateVisitor((visitor) => reachStep(visitor, slug, n));
	}, [slug, n]);

	const bookmarked = useVisitor().bookmarks.includes(slug);

	useEffect(() => {
		const onKey = (event: KeyboardEvent) => {
			const target = event.target as HTMLElement;

			// A control that handled the arrow key itself, like the Tag chips, keeps it.
			if (event.defaultPrevented) {
				return;
			}

			if (event.metaKey || event.ctrlKey || event.altKey || target.isContentEditable) {
				return;
			}

			if (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) {
				return;
			}

			const delta = { ArrowRight: 1, ArrowLeft: -1 }[event.key];

			if (!delta) {
				return;
			}

			const to = Math.min(Math.max(heading.current + delta, 1), steps.length);

			if (to === heading.current) {
				return;
			}

			heading.current = to;
			router.push(href(to));
		};

		window.addEventListener("keydown", onKey);

		return () => window.removeEventListener("keydown", onKey);
	});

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
		<div className="flex flex-1 flex-col lg:h-[calc(100dvh-3.5rem)] lg:flex-none lg:flex-row lg:overflow-hidden">
			<div className="flex min-w-0 flex-1 flex-col gap-3 p-4 md:p-6">
				<p className="text-muted-foreground text-sm">
					Experiments <span aria-hidden>/</span> {tags[0]} <span aria-hidden>/</span>{" "}
					<span className="font-medium text-foreground">{title}</span>
				</p>
				<section
					aria-label="Visualization"
					className="flex min-h-[30rem] flex-1 flex-col overflow-hidden rounded-[2rem] border bg-card shadow-sm"
				>
					<div className="flex min-h-14 flex-wrap items-center justify-between gap-3 border-b px-5 py-2.5">
						<p
							aria-live="polite"
							className="flex items-center gap-2 font-mono text-xs"
							data-trace={showingRun ? "run" : "reference"}
						>
							{showingRun ? (
								<>
									<span aria-hidden className="size-2 rounded-full bg-emerald-500" />
									<span>Your Run · {trace.events.at(-1)?.t} ms, just now</span>
								</>
							) : (
								<>
									<span aria-hidden className="size-2 rounded-full bg-muted-foreground/50" />
									<span className="text-muted-foreground">
										Reference Trace · recorded when this Experiment was written
									</span>
								</>
							)}
							{run.status === "failed" && (
								<span className="text-destructive">Run failed: {run.error}</span>
							)}
						</p>
						{/* A Recorded Experiment offers no Run: it says which versions its Reference Trace was recorded on. */}
						{!live && (
							<p className="rounded-full bg-secondary px-3 py-1 font-mono text-xs" data-recorded>
								recorded on{" "}
								{Object.entries(testedOn)
									.map(([name, version]) => `${name}@${version}`)
									.join(", ")}
							</p>
						)}
						{live && (
							<div className="flex gap-2">
								{run.status === "done" && (
									<Button
										onClick={() => setRun({ ...run, shown: !run.shown })}
										size="sm"
										variant="secondary"
									>
										{run.shown ? "Show Reference Trace" : "Show your Run"}
									</Button>
								)}
								<Button disabled={run.status === "running"} onClick={onRun} size="sm">
									{run.status === "done" ? (
										<RotateCcw aria-hidden data-icon="inline-start" />
									) : (
										<Play aria-hidden data-icon="inline-start" />
									)}
									{run.status === "running"
										? "Running…"
										: run.status === "done"
											? "Run again"
											: "Run live"}
								</Button>
							</div>
						)}
					</div>
					<div className="flex flex-1 items-center justify-center overflow-auto bg-[radial-gradient(var(--color-dots)_1px,transparent_1px)] bg-canvas bg-size-[24px_24px] p-6 md:p-10">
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

			<aside className="flex min-h-0 flex-col border-t bg-background lg:w-[28rem] lg:shrink-0 lg:border-t-0 lg:border-l xl:w-[30rem]">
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
							<section aria-labelledby="step-title" className="space-y-3">
								<p className="font-mono font-medium text-muted-foreground text-xs uppercase tracking-widest">
									Step {n} / {steps.length}
								</p>
								<h2 className="font-bold text-2xl tracking-[-0.02em]" id="step-title">
									{step.title}
								</h2>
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

							<section
								aria-label={`Code: ${codePath}`}
								className="overflow-hidden rounded-2xl border bg-[#f6f8fa] dark:bg-[#0d1117]"
							>
								<p className="border-b bg-secondary px-4 py-2 font-mono font-medium text-muted-foreground text-xs dark:bg-[#161b22]">
									{codePath}
								</p>
								<div className="relative max-h-80 overflow-auto" ref={codeBox}>
									<pre className="w-max min-w-full py-3 font-mono text-xs leading-6">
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
														className={`rounded-none bg-transparent p-0 transition-opacity duration-200 ease-out [font-size:inherit] ${dim ? "opacity-60" : ""}`}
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

							<section aria-labelledby="so-far-title" className="rounded-2xl border bg-card p-5">
								<h2
									className="mb-3 font-semibold text-muted-foreground text-xs uppercase tracking-widest"
									id="so-far-title"
								>
									So far
								</h2>
								<dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 text-sm">
									{step.values.map((value) => (
										<div className="contents" key={value.type}>
											<dt>{value.label}</dt>
											<dd className="text-right font-medium font-mono tabular-nums">
												{value.t} ms
											</dd>
										</div>
									))}
								</dl>
							</section>
							{step.docs?.length ? (
								<p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
									<span className="font-semibold text-muted-foreground text-xs uppercase tracking-widest">
										Docs
									</span>
									{step.docs.map((doc) => (
										<a
											className="group inline-flex items-center gap-0.5 font-medium underline decoration-primary decoration-2 underline-offset-4 transition-colors hover:decoration-foreground"
											href={doc.url}
											key={doc.url}
											rel="noreferrer"
											target="_blank"
										>
											{doc.title}
											<ArrowUpRight
												aria-hidden
												className="size-3.5 text-muted-foreground transition-transform duration-150 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
											/>
										</a>
									))}
								</p>
							) : null}
						</TabsPanel>

						<TabsPanel className="space-y-5 pt-5 text-sm outline-none" value="about">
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
								<h2 className="font-semibold text-muted-foreground text-xs uppercase tracking-widest">
									Tested on
								</h2>
								<dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5">
									{Object.entries(testedOn).map(([name, version]) => (
										<div className="contents" key={name}>
											<dt>{name}</dt>
											<dd className="font-mono">{version}</dd>
										</div>
									))}
								</dl>
							</section>
						</TabsPanel>
					</Tabs>
				</div>

				<div className="sticky bottom-0 z-20 flex gap-2 border-t bg-background/90 p-4 backdrop-blur-md">
					<StepLink disabled={n === 1} href={href(n - 1)}>
						<ArrowLeft aria-hidden data-icon="inline-start" />
						Back
					</StepLink>
					<StepLink disabled={!next} primary href={href(n + 1)}>
						<span className="truncate">{next ? `Next: ${next.title}` : "Last Step"}</span>
						<ArrowRight aria-hidden data-icon="inline-end" />
					</StepLink>
				</div>
			</aside>
			{props.children}
		</div>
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
