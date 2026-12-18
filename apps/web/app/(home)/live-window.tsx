"use client";

import type { ResolvedStep, Trace, VisualizationProps, Vocabulary } from "@workspace/trace";
import { Pause, Play } from "lucide-react";
import Link from "next/link";
import { type ComponentType, useEffect, useState } from "react";

type Props = {
	slug: string;
	title: string;
	trace: Trace;
	steps: ResolvedStep[];
	vocabulary: Vocabulary;
	Visualization: ComponentType<VisualizationProps>;
};

const STEP_MS = 3500;

/** An Experiment's real window, stepping through its Steps on its own; paused on hover and under reduced motion. */
export function LiveWindow({ slug, title, trace, steps, vocabulary, Visualization }: Props) {
	const [n, setN] = useState(0);
	const [paused, setPaused] = useState(false);
	const [hovered, setHovered] = useState(false);

	// Pause under reduced motion, including when it is turned on while the page is open.
	useEffect(() => {
		const query = matchMedia("(prefers-reduced-motion: reduce)");
		const sync = () => {
			if (query.matches) {
				setPaused(true);
			}
		};

		sync();
		query.addEventListener("change", sync);

		return () => query.removeEventListener("change", sync);
	}, []);

	useEffect(() => {
		if (paused || hovered) {
			return;
		}

		const id = setTimeout(() => setN((i) => (i + 1) % steps.length), STEP_MS);

		return () => clearTimeout(id);
	}, [n, paused, hovered, steps.length]);

	const step = steps[n];

	if (!step) {
		return null;
	}

	return (
		<div
			className="flex flex-col overflow-hidden rounded-[2rem] border bg-card shadow-sm"
			onPointerEnter={() => setHovered(true)}
			onPointerLeave={() => setHovered(false)}
		>
			<div className="flex items-center justify-between gap-3 border-b px-5 py-3 font-mono text-xs">
				<span className="truncate text-muted-foreground">
					<span className="text-foreground">{title}</span> · Step {n + 1} of {steps.length} ·{" "}
					{step.title}
				</span>
				<span className="flex shrink-0 items-center gap-2">
					<button
						aria-label={paused ? "Play the Steps" : "Pause the Steps"}
						className="home-press grid size-7 place-items-center rounded-full bg-secondary outline-none focus-visible:ring-2 focus-visible:ring-ring"
						onClick={() => setPaused((p) => !p)}
						type="button"
					>
						{paused ? (
							<Play aria-hidden className="size-3.5" />
						) : (
							<Pause aria-hidden className="size-3.5" />
						)}
					</button>
					<Link
						className="home-press rounded-full bg-primary px-3 py-1.5 font-semibold text-primary-foreground no-underline outline-none focus-visible:ring-2 focus-visible:ring-ring"
						href={`/${slug}/${n + 1}`}
					>
						Open this Step
					</Link>
				</span>
			</div>
			<div className="flex items-center justify-center bg-[radial-gradient(var(--color-dots)_1px,transparent_1px)] bg-canvas bg-size-[24px_24px] p-4">
				<Visualization step={step} trace={trace} vocabulary={vocabulary} />
			</div>
			<ol aria-label="Steps" className="flex gap-1 border-t px-5 py-3">
				{steps.map((s, i) => (
					<li className="flex-1" key={s.id}>
						<button
							aria-current={i === n ? "step" : undefined}
							aria-label={`Step ${i + 1}: ${s.title}`}
							className={`block h-1 w-full rounded-full outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-ring ${i <= n ? "bg-foreground" : "bg-border"}`}
							onClick={() => setN(i)}
							type="button"
						/>
					</li>
				))}
			</ol>
		</div>
	);
}
