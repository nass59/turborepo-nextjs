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
import { Button, buttonVariants } from "@workspace/design-system/components/ui/button";
import { Kbd } from "@workspace/design-system/components/ui/kbd";
import { cn } from "@workspace/design-system/lib/utils";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRouter, useSelectedLayoutSegment } from "next/navigation";
import { type ComponentType, type ReactNode, useEffect, useRef, useState } from "react";

type Props = {
	slug: string;
	title: string;
	intro: string;
	steps: ResolvedStep[];
	trace: Trace;
	vocabulary: Vocabulary;
	code: string;
	codePath: string;
	testedOn: Record<string, string>;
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
	const { slug, title, intro, vocabulary, code, codePath, testedOn, sources, live } = props;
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
	}, [n]);

	useEffect(() => {
		const onKey = (event: KeyboardEvent) => {
			const target = event.target as HTMLElement;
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
		<div className="mx-auto grid w-full max-w-7xl flex-1 content-start gap-6 px-4 pt-6 pb-28 md:px-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
			<header className="space-y-3 lg:col-start-1">
				<div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
					<h1 className="font-semibold text-2xl tracking-tight">{title}</h1>
					<p className="font-mono text-muted-foreground text-xs">
						Tested on{" "}
						{Object.entries(testedOn)
							.map(([name, version]) => `${name}@${version}`)
							.join(", ")}
					</p>
				</div>
				<p className="max-w-3xl text-muted-foreground leading-relaxed">
					<Inline text={intro} />
				</p>
			</header>

			<section
				aria-label="Visualization"
				className="flex min-h-80 flex-col overflow-hidden rounded-xl border bg-card lg:col-start-1"
			>
				<div className="flex min-h-12 flex-wrap items-center justify-between gap-2 border-b px-4 py-2 text-sm">
					<p aria-live="polite" data-trace={showingRun ? "run" : "reference"}>
						{showingRun ? (
							<span className="font-medium text-emerald-700 dark:text-emerald-400">
								Your Run · {trace.events.at(-1)?.t} ms, just now
							</span>
						) : (
							<span className="text-muted-foreground">
								Reference Trace · recorded when this Experiment was written
							</span>
						)}
						{run.status === "failed" && (
							<span className="block text-destructive">Run failed: {run.error}</span>
						)}
					</p>
					{live && (
						<div className="flex gap-2">
							{run.status === "done" && (
								<Button
									onClick={() => setRun({ ...run, shown: !run.shown })}
									size="sm"
									variant="outline"
								>
									{run.shown ? "Show Reference Trace" : "Show your Run"}
								</Button>
							)}
							<Button disabled={run.status === "running"} onClick={onRun} size="sm">
								{run.status === "running"
									? "Running…"
									: run.status === "done"
										? "Run again"
										: "Run live"}
							</Button>
						</div>
					)}
				</div>
				<div className="flex flex-1 items-center justify-center p-6">
					<props.Visualization step={step} trace={trace} vocabulary={vocabulary} />
				</div>
			</section>

			<aside className="flex flex-col gap-6 lg:sticky lg:top-6 lg:col-start-2 lg:row-span-4 lg:row-start-1 lg:self-start">
				<section aria-labelledby="step-title" className="space-y-3">
					<p className="font-mono text-muted-foreground text-xs">
						Step {n} of {steps.length}
					</p>
					<h2 className="font-semibold text-xl tracking-tight" id="step-title">
						{step.title}
					</h2>
					<p className="leading-relaxed">
						<Inline text={step.text} />
					</p>
					{step.notice && (
						<p className="rounded-lg border-amber-500 border-l-2 bg-amber-500/10 px-3 py-2 text-sm">
							<Inline text={step.notice} />
						</p>
					)}
					{step.docs?.length ? (
						<div className="text-sm">
							<p className="text-muted-foreground">Read more in the docs</p>
							<ul className="mt-1 space-y-1">
								{step.docs.map((doc) => (
									<li key={doc.url}>
										<a
											className="underline decoration-muted-foreground/50 underline-offset-4 transition-colors hover:decoration-foreground"
											href={doc.url}
											rel="noreferrer"
											target="_blank"
										>
											{doc.title}
										</a>
									</li>
								))}
							</ul>
						</div>
					) : null}
				</section>

				<section aria-labelledby="so-far-title" className="rounded-xl border bg-card p-4">
					<h2 className="mb-2 font-medium text-sm" id="so-far-title">
						So far
					</h2>
					<dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-sm">
						{step.values.map((value) => (
							<div className="contents" key={value.type}>
								<dt className="text-muted-foreground">{value.label}</dt>
								<dd className="text-right font-mono tabular-nums">{value.t} ms</dd>
							</div>
						))}
					</dl>
				</section>
			</aside>

			<section
				aria-label={`Code: ${codePath}`}
				className="overflow-x-auto rounded-xl border bg-card lg:col-start-1"
			>
				<p className="border-b px-4 py-2 font-mono text-muted-foreground text-xs">{codePath}</p>
				<pre className="py-2 font-mono text-sm">
					{code
						.trimEnd()
						.split("\n")
						.map((line, i) => {
							const on = highlighted.has(i + 1);
							return (
								<div
									className={`flex border-l-2 px-4 transition-colors duration-200 ease-out ${on ? "border-amber-500 bg-amber-500/10" : "border-transparent"}`}
									data-highlighted={on || undefined}
									key={`${i + 1}`}
								>
									<span aria-hidden className="w-8 shrink-0 select-none text-muted-foreground">
										{i + 1}
									</span>
									<code className="rounded-none bg-transparent p-0 [font-size:inherit]">
										{line || " "}
									</code>
								</div>
							);
						})}
				</pre>
			</section>

			<footer className="text-muted-foreground text-sm lg:col-start-1">
				Sources:{" "}
				{sources.map((source, i) => (
					<span key={source.url}>
						{i > 0 && " · "}
						<a className="underline underline-offset-4" href={source.url}>
							{source.title}
						</a>
					</span>
				))}
			</footer>

			<nav
				aria-label="Steps"
				className="fixed inset-x-0 bottom-0 z-10 border-t bg-background/85 backdrop-blur-md"
			>
				<div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 md:px-8">
					<StepLink disabled={n === 1} href={href(n - 1)} label={`Previous: ${label(n - 1)}`}>
						<ArrowLeft aria-hidden />
					</StepLink>
					<ol className="flex items-center">
						{steps.map((s, i) => (
							<li className="flex items-center" key={s.title}>
								{i > 0 && (
									<span
										aria-hidden
										className={`h-px w-3 transition-colors duration-200 sm:w-6 ${i < n ? "bg-foreground" : "bg-border"}`}
									/>
								)}
								<Link
									aria-current={i + 1 === n ? "step" : undefined}
									aria-label={label(i + 1)}
									className="group grid size-7 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
									href={href(i + 1)}
								>
									<span
										className={`size-2.5 rounded-full transition-[background-color,box-shadow] duration-200 group-aria-[current=step]:ring-4 group-aria-[current=step]:ring-foreground/15 ${i < n ? "bg-foreground" : "bg-border group-hover:bg-muted-foreground"}`}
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
					<p className="ml-auto hidden min-w-0 items-center gap-1.5 text-muted-foreground text-xs sm:flex">
						<span className="truncate">{step.title}</span>
						<span aria-hidden className="mx-1">
							·
						</span>
						<Kbd>←</Kbd>
						<Kbd>→</Kbd>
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
	const className = cn(buttonVariants({ size: "icon", variant: "outline" }));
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
