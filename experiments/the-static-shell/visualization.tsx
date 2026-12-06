"use client";

import type { TraceEvent, VisualizationProps } from "@workspace/trace";

const text = (event: TraceEvent | undefined, key: string) => String(event?.data[key] ?? "");

/** What the visitor's browser shows at this Step, above a timeline of the real request. */
export default function Visualization({ trace, step, vocabulary }: VisualizationProps) {
	const seen = trace.events.slice(0, step.at + 1);
	const shell = seen.find((e) => e.type === "shell-received");
	const hole = seen.find((e) => e.type === "hole-received");
	const total = trace.events.at(-1)?.t || 1;
	const url = text(trace.events[0], "url");

	return (
		<div className="flex w-full max-w-xl flex-col gap-8">
			<figure className="overflow-hidden rounded-lg border">
				<div className="flex items-center gap-1.5 border-b bg-muted/50 px-3 py-2">
					<span className="h-2.5 w-2.5 rounded-full bg-foreground/20" />
					<span className="h-2.5 w-2.5 rounded-full bg-foreground/20" />
					<span className="h-2.5 w-2.5 rounded-full bg-foreground/20" />
					<span className="ml-2 truncate font-mono text-muted-foreground text-xs">{url}</span>
				</div>
				<div className="min-h-40 space-y-4 p-6">
					{!shell && <p className="text-muted-foreground text-sm">Waiting for the server…</p>}
					{shell && (
						<Part label="Static shell · prerendered at build" tone="shell">
							<p className="font-semibold text-xl">{text(shell, "product")}</p>
						</Part>
					)}
					{shell && !hole && (
						<Part label="Suspense fallback · in the shell" tone="fallback">
							<p className="animate-pulse text-muted-foreground">{text(shell, "fallback")}</p>
						</Part>
					)}
					{hole && (
						<Part label="Dynamic hole · streamed for this request" tone="hole">
							<p>{text(hole, "stock")}</p>
						</Part>
					)}
				</div>
			</figure>

			<ol aria-label="Timeline of the request" className="relative h-24 border-t">
				{trace.events.map((event, i) => (
					<li
						className={`absolute flex -translate-x-1/2 flex-col items-center gap-1 text-xs transition-opacity duration-300 ${i <= step.at ? "opacity-100" : "opacity-20"} ${i === step.at ? "font-semibold" : ""}`}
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

const tones = {
	shell: "border-sky-500/60 text-sky-400",
	fallback: "border-dashed border-amber-500/60 text-amber-400",
	hole: "border-emerald-500/60 text-emerald-400",
};

function Part({
	label,
	tone,
	children,
}: {
	label: string;
	tone: keyof typeof tones;
	children: React.ReactNode;
}) {
	return (
		<div className={`rounded-md border p-3 ${tones[tone]}`}>
			<p className="mb-1 text-[0.7rem] uppercase tracking-wide">{label}</p>
			<div className="text-foreground">{children}</div>
		</div>
	);
}
