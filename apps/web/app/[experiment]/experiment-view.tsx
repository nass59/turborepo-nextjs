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
	const next = steps[n];
	const highlighted = new Set(step.lines);

	return (
		<div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 p-4 md:p-8">
			<header className="space-y-3">
				<div className="flex flex-wrap items-baseline justify-between gap-2">
					<h1 className="font-bold text-2xl tracking-tight">{title}</h1>
					<p className="text-muted-foreground text-sm">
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

			<div className="grid flex-1 gap-6 lg:grid-cols-[1fr_22rem]">
				<section aria-label="Visualization" className="flex min-h-72 flex-col rounded-xl border">
					<div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 text-sm">
						<p aria-live="polite" data-trace={showingRun ? "run" : "reference"}>
							{showingRun ? (
								<span className="font-medium text-emerald-500">
									Your Run · {trace.events.at(-1)?.t} ms, just now
								</span>
							) : (
								<span className="text-muted-foreground">
									Reference Trace · recorded when this Experiment was written
								</span>
							)}
							{run.status === "failed" && (
								<span className="block text-red-500">Run failed: {run.error}</span>
							)}
						</p>
						{live && (
							<div className="flex gap-2">
								{run.status === "done" && (
									<button
										className="rounded-md border px-3 py-1 text-sm"
										onClick={() => setRun({ ...run, shown: !run.shown })}
										type="button"
									>
										{run.shown ? "Show Reference Trace" : "Show your Run"}
									</button>
								)}
								<button
									className="rounded-md bg-foreground px-3 py-1 text-background text-sm disabled:opacity-60"
									disabled={run.status === "running"}
									onClick={onRun}
									type="button"
								>
									{run.status === "running"
										? "Running…"
										: run.status === "done"
											? "Run again"
											: "Run live"}
								</button>
							</div>
						)}
					</div>
					<div className="flex flex-1 items-center justify-center p-6">
						<props.Visualization step={step} trace={trace} vocabulary={vocabulary} />
					</div>
				</section>

				<div className="flex flex-col gap-6">
					<section aria-labelledby="step-title" className="space-y-3">
						<p className="text-muted-foreground text-sm">
							Step {n} of {steps.length}
						</p>
						<h2 className="font-semibold text-xl" id="step-title">
							{step.title}
						</h2>
						<p className="leading-relaxed">
							<Inline text={step.text} />
						</p>
						{step.notice && (
							<aside className="rounded-lg border-amber-500 border-l-4 bg-amber-500/10 p-3 text-sm">
								<strong>Notice: </strong>
								<Inline text={step.notice} />
							</aside>
						)}
						{step.docs?.length ? (
							<div className="text-sm">
								<p className="text-muted-foreground">Read more in the docs:</p>
								<ul className="mt-1 list-inside list-disc">
									{step.docs.map((doc) => (
										<li key={doc.url}>
											<a
												className="underline underline-offset-2"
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
						<nav aria-label="Step" className="flex gap-2 pt-2">
							{n > 1 && (
								<Link className="rounded-md border px-3 py-1.5 text-sm" href={href(n - 1)}>
									Back
								</Link>
							)}
							{next && (
								<Link
									className="rounded-md bg-foreground px-3 py-1.5 text-background text-sm"
									href={href(n + 1)}
								>
									Next: {next.title}
								</Link>
							)}
						</nav>
					</section>

					<section aria-labelledby="so-far-title" className="rounded-lg border p-4">
						<h2 className="mb-2 font-semibold text-sm" id="so-far-title">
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
				</div>
			</div>

			<section aria-label={`Code: ${codePath}`} className="overflow-x-auto rounded-xl border">
				<p className="border-b px-4 py-2 font-mono text-muted-foreground text-xs">{codePath}</p>
				<pre className="py-2 font-mono text-sm">
					{code
						.trimEnd()
						.split("\n")
						.map((line, i) => {
							const on = highlighted.has(i + 1);
							return (
								<div
									className={`flex px-4 transition-colors ${on ? "bg-amber-500/15" : ""}`}
									data-highlighted={on || undefined}
									key={`${i + 1}`}
								>
									<span aria-hidden className="w-8 shrink-0 select-none text-muted-foreground">
										{i + 1}
									</span>
									<code>{line || " "}</code>
								</div>
							);
						})}
				</pre>
			</section>

			<footer className="flex flex-col gap-4">
				<nav aria-label="Steps">
					<ol className="flex flex-wrap gap-2">
						{steps.map((s, i) => (
							<li key={s.title}>
								<Link
									aria-current={i + 1 === n ? "step" : undefined}
									className="block rounded-md border px-3 py-1.5 text-sm aria-[current=step]:bg-foreground aria-[current=step]:text-background"
									href={href(i + 1)}
								>
									{i + 1}. {s.title}
								</Link>
							</li>
						))}
					</ol>
				</nav>
				<p className="text-muted-foreground text-sm">
					Sources:{" "}
					{sources.map((source, i) => (
						<span key={source.url}>
							{i > 0 && " · "}
							<a className="underline underline-offset-2" href={source.url}>
								{source.title}
							</a>
						</span>
					))}
				</p>
			</footer>
			{props.children}
		</div>
	);
}
