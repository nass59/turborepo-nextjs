"use client";

import type { VisualizationProps } from "@workspace/trace";

/** A page preview filling in as the response streams, above a timeline of the Trace. */
export default function Visualization({ trace, step, vocabulary }: VisualizationProps) {
	const seen = trace.events.slice(0, step.at + 1);
	const has = (type: string) => seen.some((e) => e.type === type);
	const total = trace.events.at(-1)?.t || 1;

	return (
		<div className="flex w-full max-w-xl flex-col gap-8">
			<div aria-hidden className="space-y-3 rounded-lg border p-6">
				<div
					className={`h-6 w-2/3 rounded transition-colors duration-300 ${has("shell-received") ? "bg-foreground/80" : "bg-muted"}`}
				/>
				<div
					className={`h-4 w-1/3 rounded transition-colors duration-300 ${has("hole-received") ? "bg-emerald-500" : has("shell-received") ? "animate-pulse bg-foreground/20" : "bg-muted"}`}
				/>
			</div>
			<ol aria-label="Trace" className="relative h-24 border-t">
				{trace.events.map((event, i) => (
					<li
						className={`absolute top-0 flex -translate-x-1/2 flex-col items-center gap-1 text-xs transition-opacity duration-300 ${i <= step.at ? "opacity-100" : "opacity-20"} ${i === step.at ? "font-semibold" : ""}`}
						key={`${event.type}-${i}`}
						style={{ left: `${(event.t / total) * 100}%`, top: i % 2 ? "2.75rem" : "0.25rem" }}
					>
						<span className="h-2 w-2 rounded-full bg-current" />
						<span className="whitespace-nowrap">
							{vocabulary[event.type]} · {event.t} ms
						</span>
					</li>
				))}
			</ol>
		</div>
	);
}
