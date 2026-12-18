"use client";

import type { VisualizationProps } from "@workspace/trace";
import type { CSSProperties } from "react";
import { ms, story } from "./story";

// Drawing units of the viewBox. Time runs left to right: your app on top, AI Gateway below.
const W = 560;
const X0 = 150;
const X1 = W - 20;
const APP = 60;
const GATEWAY = 160;
const AXIS = 215;

// Transitions, not keyframes: stepping quickly retargets the motion instead of queueing it.
const move = "transition-[transform,opacity] duration-500 motion-reduce:transition-none";
const ease = { transitionTimingFunction: "cubic-bezier(0.77, 0, 0.175, 1)" };
const fade = (on: boolean) =>
	`transition-opacity duration-300 motion-reduce:transition-none ${on ? "opacity-100" : "opacity-0"}`;

/**
 * The Technical view: a swimlane of one streamed answer. The prompt goes to AI Gateway, nothing comes
 * back for a while, then the chunks cross one by one; the text below fills in as they arrive.
 */
export default function Swimlane(props: VisualizationProps) {
	const { trace, step } = props;
	const s = story(props);
	const now = trace.events[step.at]?.t ?? 0;
	const end = trace.events.at(-1)?.t ?? 0;
	// ponytail: the axis never shrinks below 1 s, so a slower Run visibly lands further right.
	const domain = Math.max(1000, Math.ceil(end / 500) * 500);
	const x = (t: number) => X0 + (t / domain) * (X1 - X0);
	const ticks = Array.from({ length: domain / 500 + 1 }, (_, i) => i * 500);
	const firstIn = s.heard[0]?.shown ?? false;
	const playhead: CSSProperties = { ...ease, transform: `translateX(${x(now)}px)` };

	return (
		<div className="flex w-full max-w-[44rem] flex-col items-center gap-6">
			<svg
				aria-label={`Timeline of one streamed answer from ${s.model}: the first chunk arrives at ${ms(s.firstT)}, then ${s.count} chunks until ${ms(s.lastT)}. Usage: ${s.inputTokens} tokens in, ${s.outputTokens} out.`}
				className="w-full min-w-0 overflow-visible font-mono text-[12px]"
				role="img"
				viewBox={`0 0 ${W} 262`}
			>
				{/* Lanes */}
				<text className="fill-muted-foreground tracking-widest" x="16" y={APP + 4}>
					YOUR APP
				</text>
				<text className="fill-muted-foreground" x="16" y={APP + 20}>
					streamText
				</text>
				<text className="fill-muted-foreground tracking-widest" x="16" y={GATEWAY + 4}>
					AI GATEWAY
				</text>
				<text className="fill-muted-foreground" x="16" y={GATEWAY + 20}>
					{s.model}
				</text>
				<line className="stroke-border" strokeWidth="2" x1={X0} x2={X1} y1={APP} y2={APP} />
				<line className="stroke-border" strokeWidth="2" x1={X0} x2={X1} y1={GATEWAY} y2={GATEWAY} />

				{/* The prompt, sent at 0. */}
				<path
					className="fill-none stroke-muted-foreground"
					d={`M${X0} ${APP + 8} V ${GATEWAY - 10} m -4 -6 l 4 6 l 4 -6`}
					strokeWidth="1.5"
				/>
				<text className="fill-muted-foreground" x={X0 + 8} y={(APP + GATEWAY) / 2 + 4}>
					prompt
				</text>

				{/* The wait for the first token: drawn faint in full, solid up to the playhead. */}
				<rect
					className="fill-(--cf-wait)"
					height="8"
					opacity="0.35"
					rx="4"
					width={Math.max(x(s.firstT) - X0, 1)}
					x={X0}
					y={GATEWAY - 4}
				/>
				<rect
					className={`fill-(--cf-wait) ${move}`}
					height="8"
					rx="4"
					style={{
						...ease,
						transform: `scaleX(${Math.min(1, now / Math.max(1, s.firstT))})`,
						transformOrigin: `${X0}px 0`,
					}}
					width={Math.max(x(s.firstT) - X0, 1)}
					x={X0}
					y={GATEWAY - 4}
				/>
				<text
					className="fill-muted-foreground"
					textAnchor="middle"
					x={(X0 + x(s.firstT)) / 2}
					y={GATEWAY - 12}
				>
					waiting for the first token
				</text>

				{/* Each chunk crosses up to your app at its own time. */}
				{s.heard.map((h, i) => (
					<g className={fade(h.shown)} key={`${h.t}-${i}`}>
						<line
							className="stroke-(--cf-token-line)/40"
							x1={x(h.t)}
							x2={x(h.t)}
							y1={GATEWAY - 6}
							y2={APP + 6}
						/>
						<rect
							className="fill-(--cf-token)"
							height="12"
							rx="1"
							width="3"
							x={x(h.t) - 1.5}
							y={APP - 6}
						/>
					</g>
				))}
				<g className={fade(firstIn)}>
					<text className="fill-foreground" textAnchor="end" x={x(s.firstT) - 6} y={APP - 14}>
						{ms(s.firstT)}
					</text>
				</g>
				<g className={fade(s.quiet)}>
					<text className="fill-foreground" textAnchor="end" x={X1} y={APP - 28}>
						{s.count} chunks · {ms(s.lastT)}
					</text>
				</g>
				<g className={fade(s.tallied)}>
					<text className="fill-foreground" textAnchor="end" x={X1} y={GATEWAY + 20}>
						usage: {s.inputTokens} in · {s.outputTokens} out
					</text>
				</g>

				{/* Time axis and the playhead at this Step's event. */}
				{ticks.map((t) => (
					<g key={t}>
						<line className="stroke-border" x1={x(t)} x2={x(t)} y1={AXIS} y2={AXIS + 6} />
						<text className="fill-muted-foreground" textAnchor="middle" x={x(t)} y={AXIS + 20}>
							{t}
						</text>
					</g>
				))}
				<line className="stroke-border" x1={X0} x2={X1} y1={AXIS} y2={AXIS} />
				<g className={move} style={playhead}>
					<line
						className="stroke-foreground/40"
						strokeDasharray="2 3"
						x1="0"
						x2="0"
						y1="30"
						y2={AXIS}
					/>
					<rect className="fill-foreground" height="16" rx="8" width="64" x="-32" y={AXIS + 26} />
					<text className="fill-background" textAnchor="middle" y={AXIS + 37.5}>
						{ms(now)}
					</text>
				</g>
			</svg>

			{/* What your app has received so far: the answer fills in chunk by chunk. */}
			<p
				aria-hidden
				className="min-h-24 w-full max-w-md rounded-xl border bg-card p-3 text-left text-sm leading-relaxed shadow-sm"
			>
				{s.heard.map((h, i) => (
					<span className={h.shown ? "" : "opacity-0"} key={`${h.t}-${i}`}>
						{h.text}
					</span>
				))}
			</p>
		</div>
	);
}
