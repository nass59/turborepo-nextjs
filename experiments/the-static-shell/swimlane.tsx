"use client";

import type { TraceEvent, VisualizationProps } from "@workspace/trace";
import type { CSSProperties } from "react";

// Drawing units of the viewBox. Time runs left to right; Browser on top, Server below.
const W = 560;
const X0 = 140;
const X1 = W - 20;
const BROWSER = 56;
const SERVER = 176;
const BUILD = { x: 62, y: SERVER };

const ms = (t: number) => `${Math.round(t)} ms`;
const text = (event: TraceEvent | undefined, key: string) => String(event?.data[key] ?? "");

// Transitions, not keyframes: holding → retargets the motion instead of queueing it.
const move = "transition-[transform,opacity] duration-500 motion-reduce:transition-none";
const ease = { transitionTimingFunction: "cubic-bezier(0.77, 0, 0.175, 1)" };
const at = (x: number, y: number): CSSProperties => ({
	...ease,
	transform: `translate(${x}px, ${y}px)`,
});

/** A swimlane timeline of the one response: the shell crosses at once, the hole crosses later. */
export default function Swimlane({ trace, step }: VisualizationProps) {
	const find = (type: string) => trace.events.find((e) => e.type === type);
	const shell = find("shell-received");
	const hole = find("hole-received");
	const end = trace.events.at(-1)?.t ?? 0;
	const now = trace.events[step.at]?.t ?? 0;
	// ponytail: the axis never shrinks below 1 s, so a slower Run visibly lands further right.
	const domain = Math.max(1000, Math.ceil(end / 250) * 250);
	const x = (t: number) => X0 + (t / domain) * (X1 - X0);
	const ticks = Array.from({ length: domain / 250 + 1 }, (_, i) => i * 250);

	const shellT = shell?.t ?? 0;
	const holeT = hole?.t ?? end;
	const seen = (e?: TraceEvent) => Boolean(e) && trace.events.indexOf(e as TraceEvent) <= step.at;
	const shellIn = seen(shell);
	const holeIn = seen(hole);

	return (
		<div className="flex w-full max-w-[44rem] flex-col items-center gap-8">
			<svg
				aria-label={`Timeline of one response: the shell arrives at ${ms(shellT)}, the stock count at ${ms(holeT)}, on the same connection.`}
				className="w-full min-w-0 flex-1 overflow-visible font-mono text-[12px]"
				role="img"
				viewBox={`0 0 ${W} 264`}
			>
				{/* Lanes */}
				<text className="fill-muted-foreground tracking-widest" x="16" y="34">
					BROWSER
				</text>
				<text className="fill-muted-foreground tracking-widest" x="16" y="154">
					SERVER
				</text>
				<line className="stroke-border" strokeWidth="2" x1="16" x2={X1} y1={BROWSER} y2={BROWSER} />
				<line className="stroke-border" strokeWidth="2" x1={X0} x2={X1} y1={SERVER} y2={SERVER} />

				{/* The one connection: opened by the request, closed when the response ends. */}
				<rect
					className="fill-foreground/[0.04] stroke-foreground/15"
					height="84"
					rx="10"
					strokeDasharray="4 4"
					width={Math.max(x(end) - X0, 24)}
					x={X0}
					y="74"
				/>
				<text
					className="fill-muted-foreground"
					textAnchor="middle"
					x={(X0 + Math.max(x(end), X0 + 260)) / 2}
					y="120"
				>
					one connection · one response
				</text>
				<path
					className="fill-none stroke-muted-foreground"
					d={`M${X0 + 10} 80 v 26 m -4 -6 l 4 6 l 4 -6`}
					strokeWidth="1.5"
				/>
				<text className="fill-muted-foreground" x={X0 + 18} y="96">
					GET {text(trace.events[0], "url").replace(/^[^/]*/, "") || "/"}
				</text>

				{/* Built ahead of time: the shell waits on the shelf before any request. */}
				<rect
					className="fill-none stroke-[#00696c]/50 dark:stroke-[#7dd5d7]/50"
					height="30"
					rx="8"
					strokeDasharray="3 3"
					width="88"
					x={BUILD.x - 44}
					y={SERVER - 15}
				/>
				<text className="fill-muted-foreground" textAnchor="middle" x={BUILD.x} y={SERVER + 30}>
					made at next build
				</text>

				{/* Made for this request: Stock renders on the server until the hole is ready. */}
				<Bar
					className="fill-[#636100]/70 dark:fill-primary/70"
					from={X0}
					now={x(now)}
					to={x(holeT)}
					y={SERVER}
				/>
				<text className="fill-muted-foreground" x={X0 + 8} y={SERVER + 30}>
					Stock renders for this request
				</text>

				{/* What the browser holds while it waits: the fallback, shipped inside the shell. */}
				<Bar
					className="fill-[#7a785f]/50 dark:fill-[#cbc998]/50"
					dashed
					from={x(shellT)}
					now={x(now)}
					to={x(holeT)}
					y={BROWSER}
				/>
				<text
					className={`fill-muted-foreground ${move}`}
					opacity={shellIn ? 1 : 0}
					style={ease}
					x={x(shellT) + 32}
					y={BROWSER - 12}
				>
					{text(shell, "fallback")}
				</text>

				<Packet
					label="shell"
					style={at(shellIn ? x(shellT) : BUILD.x, shellIn ? BROWSER : BUILD.y)}
					time={shellIn ? ms(shellT) : undefined}
					tone="shell"
				/>
				<Packet
					label="stock"
					opacity={holeIn ? 1 : 0}
					style={at(x(holeT), holeIn ? BROWSER : SERVER)}
					time={holeIn ? ms(holeT) : undefined}
					tone="hole"
				/>

				{/* Time axis and the playhead at this Step's event. */}
				{ticks.map((t) => (
					<g key={t}>
						<line className="stroke-border" x1={x(t)} x2={x(t)} y1="218" y2="224" />
						<text className="fill-muted-foreground" textAnchor="middle" x={x(t)} y="238">
							{t}
						</text>
					</g>
				))}
				<line className="stroke-border" x1={X0} x2={X1} y1="218" y2="218" />
				<g className={move} style={at(x(now), 0)}>
					<line
						className="stroke-foreground/40"
						strokeDasharray="2 3"
						x1="0"
						x2="0"
						y1="40"
						y2="218"
					/>
					<rect className="fill-foreground" height="16" rx="8" width="56" x="-28" y="244" />
					<text className="fill-background" textAnchor="middle" y="255.5">
						{ms(now)}
					</text>
				</g>
			</svg>

			<MiniPage
				fallback={text(shell, "fallback")}
				hole={holeIn}
				product={text(shell, "product")}
				shell={shellIn}
				stock={text(hole, "stock")}
			/>
		</div>
	);
}

/** A span of time, drawn faint in full and solid up to the playhead. */
function Bar(props: {
	from: number;
	to: number;
	now: number;
	y: number;
	className: string;
	dashed?: boolean;
}) {
	const { from, to, now, y, className, dashed } = props;
	const width = Math.max(to - from, 1);
	const shown = Math.min(Math.max((now - from) / width, 0), 1);
	return (
		<g className={className}>
			<rect height="8" opacity="0.25" rx="4" width={width} x={from} y={y - 4} />
			<rect
				className={move}
				height="8"
				rx="4"
				strokeDasharray={dashed ? "4 3" : undefined}
				style={{ ...ease, transform: `scaleX(${shown})`, transformOrigin: `${from}px 0` }}
				width={width}
				x={from}
				y={y - 4}
			/>
		</g>
	);
}

const packetTones = {
	shell: "fill-[#00696c] dark:fill-[#7dd5d7]",
	hole: "fill-primary stroke-[#636100] dark:stroke-transparent",
};

function Packet(props: {
	label: string;
	tone: keyof typeof packetTones;
	style: CSSProperties;
	time?: string;
	opacity?: number;
}) {
	return (
		<g className={move} opacity={props.opacity ?? 1} style={props.style}>
			<rect className={packetTones[props.tone]} height="22" rx="7" width="48" x="-24" y="-11" />
			<text
				className={props.tone === "shell" ? "fill-white dark:fill-[#00363a]" : "fill-[#181811]"}
				textAnchor="middle"
				y="4"
			>
				{props.label}
			</text>
			<text
				className={`fill-foreground transition-opacity duration-200 motion-reduce:transition-none ${props.time ? "opacity-100" : "opacity-0"}`}
				textAnchor="middle"
				y="-18"
			>
				{props.time}
			</text>
		</g>
	);
}

/** The page in the visitor's browser, filling in as the response arrives. */
export function MiniPage(props: {
	shell: boolean;
	hole: boolean;
	product: string;
	fallback: string;
	stock: string;
}) {
	const fade = (on: boolean) =>
		`[grid-area:1/1] transition-[opacity,filter] duration-300 ease-out motion-reduce:transition-none ${on ? "opacity-100" : "opacity-0 blur-[2px]"}`;
	return (
		<figure
			aria-hidden
			className="w-80 shrink-0 overflow-hidden rounded-xl border bg-card text-base shadow-md"
		>
			<div className="flex gap-1 border-b bg-secondary px-2.5 py-2">
				<span className="size-1.5 rounded-full bg-muted-foreground/40" />
				<span className="size-1.5 rounded-full bg-muted-foreground/40" />
				<span className="size-1.5 rounded-full bg-muted-foreground/40" />
			</div>
			<div className="grid gap-2 p-3">
				<div className="grid">
					<p className={`${fade(!props.shell)} text-muted-foreground`}>Waiting…</p>
					<p
						className={`${fade(props.shell)} rounded-md bg-[#00696c]/10 px-2 py-1.5 font-semibold dark:bg-[#7dd5d7]/10`}
					>
						{props.product}
					</p>
				</div>
				<div className="grid">
					<p
						className={`${fade(props.shell && !props.hole)} animate-pulse rounded-md border border-[#7a785f]/60 border-dashed px-2 py-1.5 text-muted-foreground motion-reduce:animate-none`}
					>
						{props.fallback}
					</p>
					<p className={`${fade(props.hole)} rounded-md bg-primary/25 px-2 py-1.5`}>
						{props.stock}
					</p>
				</div>
			</div>
		</figure>
	);
}
