"use client";

import type { TraceEvent, VisualizationProps } from "@workspace/trace";
import { type ComponentType, lazy, type ReactNode, Suspense, useSyncExternalStore } from "react";
import Store from "./store";
import Swimlane from "./swimlane";

const text = (event: TraceEvent | undefined, key: string) => String(event?.data[key] ?? "");

// ponytail: prototype switch, unlisted. Delete it and the losing variants once a style wins (#154).
const variants: Record<string, ComponentType<VisualizationProps>> = {
	"2d": Swimlane,
	anatomy: Store,
	"3d": (props) => (
		<Suspense
			fallback={<div className="aspect-[16/10] w-full max-w-[56rem] rounded-2xl border bg-card" />}
		>
			<Diorama {...props} />
		</Suspense>
	),
	"anatomy-gl": (props) => (
		<Suspense fallback={<Store {...props} />}>
			<Glow {...props} />
		</Suspense>
	),
};
// three.js loads only when `?viz=3d` asks for it, the shaders only for `?viz=anatomy-gl`.
const Diorama = lazy(() => import("./diorama"));
const Glow = lazy(() => import("./glow"));
const onPopState = (change: () => void) => {
	window.addEventListener("popstate", change);
	return () => window.removeEventListener("popstate", change);
};
const readViz = () => new URLSearchParams(window.location.search).get("viz") ?? "";

/** `?viz=<name>` picks a prototype drawing; anything else draws the default one. */
export default function Visualization(props: VisualizationProps) {
	const viz = useSyncExternalStore(onPopState, readViz, () => "");
	const Variant = variants[viz] ?? Browser;
	return <Variant {...props} />;
}

/** What the visitor's browser shows at this Step, above a timeline of the real request. */
function Browser({ trace, step, vocabulary }: VisualizationProps) {
	const seen = trace.events.slice(0, step.at + 1);
	const shell = seen.find((e) => e.type === "shell-received");
	const hole = seen.find((e) => e.type === "hole-received");
	const total = trace.events.at(-1)?.t || 1;
	const url = text(trace.events[0], "url");
	// Hidden layers already hold the text of later events, so each slot keeps its final size.
	const product = text(
		trace.events.find((e) => e.type === "shell-received"),
		"product",
	);
	const fallback = text(
		trace.events.find((e) => e.type === "shell-received"),
		"fallback",
	);
	const stock = text(
		trace.events.find((e) => e.type === "hole-received"),
		"stock",
	);

	return (
		<div className="flex w-full max-w-xl flex-col gap-8">
			<figure className="overflow-hidden rounded-2xl border bg-card shadow-lg">
				<div className="flex items-center gap-1.5 border-b bg-secondary px-4 py-2.5">
					<span className="size-2.5 rounded-full bg-[#ff5f57]" />
					<span className="size-2.5 rounded-full bg-[#febc2e]" />
					<span className="size-2.5 rounded-full bg-[#28c840]" />
					<span className="ml-2 truncate rounded-full bg-card px-3 py-0.5 font-mono text-muted-foreground text-xs">
						{url}
					</span>
				</div>
				<div className="grid gap-4 p-6">
					<Slot>
						<Layer on={!shell}>
							<p className="py-3 text-muted-foreground text-sm">Waiting for the server…</p>
						</Layer>
						<Layer on={Boolean(shell)}>
							<Part label="Static shell · prerendered at build" tone="shell">
								<p className="font-semibold text-xl">{product}</p>
							</Part>
						</Layer>
					</Slot>
					<Slot>
						<Layer on={Boolean(shell) && !hole}>
							<Part label="Suspense fallback · in the shell" tone="fallback">
								<p className="animate-pulse text-muted-foreground">{fallback}</p>
							</Part>
						</Layer>
						<Layer on={Boolean(hole)}>
							<Part label="Dynamic hole · streamed for this request" tone="hole">
								<p>{stock}</p>
							</Part>
						</Layer>
					</Slot>
				</div>
			</figure>

			<ol aria-label="Timeline of the request" className="relative h-24 border-t">
				{trace.events.map((event, i) => (
					<li
						className={`absolute flex flex-col gap-1 text-xs ${align(event.t / total)} transition-[opacity,color] duration-200 ease-out ${i <= step.at ? "opacity-100" : "opacity-30"} ${i === step.at ? "text-foreground" : "text-muted-foreground"}`}
						key={`${event.type}-${i}`}
						style={{ left: `${(event.t / total) * 100}%`, top: i % 2 ? "2.75rem" : "0.25rem" }}
					>
						<span className="size-2 rounded-full bg-current" />
						<span className="whitespace-nowrap">
							{vocabulary[event.type]} · {event.t} ms
						</span>
					</li>
				))}
			</ol>
		</div>
	);
}

/** Labels near an edge line up with it instead of spilling out of the stage. */
const align = (x: number) =>
	x < 0.15
		? "items-start"
		: x > 0.85
			? "-translate-x-full items-end"
			: "-translate-x-1/2 items-center";

/** Stacks its Layers in one grid cell, so the slot keeps the size of its largest state. */
const Slot = ({ children }: { children: ReactNode }) => <div className="grid">{children}</div>;

/** One state of a Slot. Transitions, not keyframes, so holding → retargets instead of queueing. */
function Layer({ on, children }: { on: boolean; children: ReactNode }) {
	return (
		<div
			aria-hidden={!on}
			className={`[grid-area:1/1] transition-[opacity,translate,filter] duration-200 ease-out ${on ? "opacity-100" : "pointer-events-none opacity-0 motion-safe:translate-y-1 motion-safe:blur-[2px]"}`}
			inert={!on}
		>
			{children}
		</div>
	);
}

const tones = {
	shell:
		"border-[#00696c]/40 bg-[#00696c]/5 text-[#00696c] dark:border-[#7dd5d7]/40 dark:text-[#7dd5d7]",
	fallback: "border-dashed border-[#7a785f]/60 text-[#616038] dark:text-[#cbc998]",
	hole: "border-primary bg-primary/10 text-[#636100] shadow-[0_0_20px_rgb(249_245_6/0.15)] dark:text-primary",
};

function Part({
	label,
	tone,
	children,
}: {
	label: string;
	tone: keyof typeof tones;
	children: ReactNode;
}) {
	return (
		<div className={`rounded-xl border p-3.5 ${tones[tone]}`}>
			<p className="mb-1 font-mono font-medium text-[0.7rem] uppercase tracking-wider">{label}</p>
			<div className="text-foreground">{children}</div>
		</div>
	);
}
