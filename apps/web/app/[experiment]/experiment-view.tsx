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
	if (!res.ok) throw new Error(`the Run endpoint returned ${res.status}`);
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
			if (event.defaultPrevented) return;
			if (event.metaKey || event.ctrlKey || event.altKey || target.isContentEditable) return;
			if (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
			const delta = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
			if (!delta) return;
			const to = Math.min(Math.max(heading.current + delta, 1), steps.length);
			if (to === heading.current) return;
			heading.current = to;
			router.push(href(to));
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	});

	if (!step) return null;
	const highlighted = new Set(step.lines);
	const label = (to: number) => `Step ${to}: ${steps[to - 1]?.title}`;

	return (
		<div className="mx-auto grid w-full max-w-[90rem] flex-1 content-start gap-6 px-4 pt-8 pb-28 md:px-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-10 xl:grid-cols-[minmax(0,1fr)_26rem]">
			<header className="space-y-4 lg:col-start-1">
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
				<h1 className="font-bold text-3xl tracking-[-0.02em] md:text-4xl">{title}</h1>
				<p className="max-w-3xl text-muted-foreground leading-relaxed">
					<Inline text={intro} />
				</p>
				<div className="flex flex-wrap gap-2">
					<Toggle
						className={cn(buttonVariants({ size: "sm", variant: "secondary" }), "group")}
						onPressedChange={() => updateVisitor((visitor) => toggleBookmark(visitor, slug))}
						pressed={bookmarked}
					>
						<Bookmark
							aria-hidden
							className="group-data-pressed:fill-current"
							data-icon="inline-start"
						/>
						Bookmark
					</Toggle>
					<a
						className={buttonVariants({ size: "sm", variant: "ghost" })}
						href={`${siteConfig.links.discussions}?discussions_q=${encodeURIComponent(`"${title}"`)}`}
						rel="noreferrer"
						target="_blank"
					>
						<MessagesSquare aria-hidden data-icon="inline-start" />
						Discuss on GitHub
					</a>
				</div>
			</header>

			<section
				aria-label="Visualization"
				className="flex min-h-[30rem] flex-col overflow-hidden rounded-[2rem] border bg-card shadow-sm lg:col-start-1"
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
				<div className="flex flex-1 items-center justify-center bg-[radial-gradient(var(--color-dots)_1px,transparent_1px)] bg-canvas bg-size-[24px_24px] p-6 md:p-10">
					<props.Visualization step={step} trace={trace} vocabulary={vocabulary} />
				</div>
			</section>

			<aside className="flex flex-col gap-6 lg:sticky lg:top-22 lg:col-start-2 lg:row-span-4 lg:row-start-1 lg:self-start">
				<section aria-labelledby="step-title" className="space-y-4">
					<p className="font-mono font-medium text-muted-foreground text-xs uppercase tracking-widest">
						Step {n} of {steps.length}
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
					{step.docs?.length ? (
						<div className="space-y-2 text-sm">
							<p className="font-semibold text-muted-foreground text-xs uppercase tracking-widest">
								Read more in the docs
							</p>
							<ul className="space-y-1.5">
								{step.docs.map((doc) => (
									<li key={doc.url}>
										<a
											className="group inline-flex items-center gap-1 font-medium underline decoration-primary decoration-2 underline-offset-4 transition-colors hover:decoration-foreground"
											href={doc.url}
											rel="noreferrer"
											target="_blank"
										>
											{doc.title}
											<ArrowUpRight
												aria-hidden
												className="size-3.5 text-muted-foreground transition-transform duration-150 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
											/>
										</a>
									</li>
								))}
							</ul>
						</div>
					) : null}
				</section>

				<section
					aria-labelledby="so-far-title"
					className="rounded-2xl border bg-card p-5 shadow-sm"
				>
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
								<dd className="text-right font-medium font-mono tabular-nums">{value.t} ms</dd>
							</div>
						))}
					</dl>
				</section>
			</aside>

			<section
				aria-label={`Code: ${codePath}`}
				className="overflow-hidden rounded-2xl border bg-[#f6f8fa] lg:col-start-1 dark:bg-[#0d1117]"
			>
				<div className="flex items-center justify-between border-b bg-secondary px-4 py-2.5 dark:bg-[#161b22]">
					<p className="font-mono font-medium text-muted-foreground text-xs">{codePath}</p>
					<span aria-hidden className="flex gap-1.5">
						<span className="size-2.5 rounded-full bg-[#ff5f57]" />
						<span className="size-2.5 rounded-full bg-[#febc2e]" />
						<span className="size-2.5 rounded-full bg-[#28c840]" />
					</span>
				</div>
				<pre className="overflow-x-auto py-3 font-mono text-[13px] leading-6">
					{code.map((line, i) => {
						const on = highlighted.has(i + 1);
						const dim = highlighted.size > 0 && !on;
						return (
							<div
								className={`flex border-l-2 px-4 transition-[background-color,border-color,opacity] duration-200 ease-out ${on ? "border-primary bg-primary/15 dark:bg-primary/10" : "border-transparent"}`}
								data-highlighted={on || undefined}
								key={`${i + 1}`}
							>
								<span aria-hidden className="w-8 shrink-0 select-none text-muted-foreground">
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
			</section>

			<footer className="text-muted-foreground text-sm lg:col-start-1">
				<span className="font-semibold text-xs uppercase tracking-widest">Sources</span>{" "}
				{sources.map((source, i) => (
					<span key={source.url}>
						{i > 0 && " · "}
						<a className="underline underline-offset-4 hover:text-foreground" href={source.url}>
							{source.title}
						</a>
					</span>
				))}
			</footer>

			<nav
				aria-label="Steps"
				className="fixed inset-x-0 bottom-0 z-10 border-t lg:left-64 bg-background/80 backdrop-blur-md"
			>
				<div className="mx-auto flex max-w-[90rem] items-center gap-2 px-4 py-3 sm:gap-3 md:px-10">
					<StepLink disabled={n === 1} href={href(n - 1)} label={`Previous: ${label(n - 1)}`}>
						<ArrowLeft aria-hidden />
					</StepLink>
					<ol className="flex items-center">
						{steps.map((s, i) => (
							<li className="flex items-center" key={s.title}>
								{i > 0 && (
									<span
										aria-hidden
										className={`h-0.5 w-2 rounded-full transition-colors duration-200 sm:w-6 ${i < n ? "bg-foreground" : "bg-border"}`}
									/>
								)}
								<Link
									aria-current={i + 1 === n ? "step" : undefined}
									aria-label={label(i + 1)}
									className="group grid size-7 place-items-center rounded-full sm:size-8 outline-none focus-visible:ring-2 focus-visible:ring-ring"
									href={href(i + 1)}
								>
									<span
										className={`size-2.5 rounded-full transition-[background-color,box-shadow,transform] duration-200 ease-out group-aria-[current=step]:scale-125 group-aria-[current=step]:bg-primary group-aria-[current=step]:shadow-[0_0_0_3px_var(--color-foreground),0_0_14px_rgb(249_245_6/0.6)] ${i < n ? "bg-foreground" : "bg-border group-hover:bg-muted-foreground"}`}
									/>
								</Link>
							</li>
						))}
					</ol>
					<StepLink
						disabled={n === steps.length}
						href={href(n + 1)}
						label={`Next: ${label(n + 1)}`}
					>
						<ArrowRight aria-hidden />
					</StepLink>
					<p className="ml-auto hidden min-w-0 items-center gap-2 text-sm sm:flex">
						<span className="font-mono text-muted-foreground text-xs">
							{n}/{steps.length}
						</span>
						<span className="truncate font-medium">{step.title}</span>
						<span className="ml-2 flex gap-1">
							<Kbd>←</Kbd>
							<Kbd>→</Kbd>
						</span>
						<span className="sr-only">Use the arrow keys to move between Steps</span>
					</p>
				</div>
			</nav>
			{props.children}
		</div>
	);
}

function StepLink({
	disabled,
	href,
	label,
	children,
}: {
	disabled: boolean;
	href: string;
	label: string;
	children: ReactNode;
}) {
	const className = cn(buttonVariants({ size: "icon-lg", variant: "secondary" }));
	if (disabled)
		return (
			<span aria-hidden className={`${className} opacity-40`}>
				{children}
			</span>
		);
	return (
		<Link aria-label={label} className={className} href={href}>
			{children}
		</Link>
	);
}
