"use client";

import type { TraceEvent, VisualizationProps } from "@workspace/trace";
import { ms } from "./story";

// Drawing units of the viewBox. Time runs left to right: the page on top, the Server Action below.
const W = 560;
const X0 = 150;
const X1 = W - 30;
const PAGE = 80;
const SERVER = 180;
const AXIS = 240;

const move = "transition-[transform,opacity] duration-500 motion-reduce:transition-none";
const ease = { transitionTimingFunction: "cubic-bezier(0.77, 0, 0.175, 1)" };
const fade = (on: boolean) =>
	`transition-opacity duration-300 motion-reduce:transition-none ${on ? "opacity-100" : "opacity-0"}`;

/**
 * The Technical view: what the page shows against what the Server Action decides. useOptimistic puts
 * the new score up at once; the action's answer either confirms it or rolls it back.
 */
export default function Swimlane({ trace, step }: VisualizationProps) {
	const find = (type: string) => trace.events.find((e) => e.type === type);
	// By position, not time: two events can share a timestamp, and Steps anchor on positions.
	const seen = (e?: TraceEvent) => e !== undefined && trace.events.indexOf(e) <= step.at;
	const now = trace.events[step.at]?.t ?? 0;
	const end = trace.events.at(-1)?.t ?? 0;
	// ponytail: the axis never shrinks below 1.25 s, so a slower Run visibly lands further right.
	const domain = Math.max(1250, Math.ceil(end / 250) * 250);
	const x = (t: number) => X0 + (t / domain) * (X1 - X0);
	const ticks = Array.from({ length: domain / 250 + 1 }, (_, i) => i * 250);
	// Every score the page showed, in order; O(n) in events, n is 6 per Trace.
	const shown = trace.events.filter((e) => typeof e.data.score === "string");
	// Where each score's chip sits: at its time, nudged right when it would cover the one before (the
	// confirmed goal and the next guess are about 2 ms apart). O(n).
	const chipX: number[] = [];

	for (const e of shown) {
		chipX.push(Math.max(x(e.t), (chipX.at(-1) ?? Number.NEGATIVE_INFINITY) + 30));
	}

	// Each shot's check on the server: from the shot to the answer that settles the score.
	const checks = [
		{ from: find("shot"), to: find("goal-confirmed") },
		{ from: find("offside-shot"), to: find("rolled-back") },
	];

	return (
		<svg
			aria-label={`What the page shows against the Server Action: the guessed score is up at ${ms(shown[0]?.t ?? 0)}, the server confirms the first goal at ${ms(checks[0]?.to?.t ?? 0)} and rolls the second back at ${ms(checks[1]?.to?.t ?? 0)}.`}
			className="w-full max-w-[44rem] min-w-0 overflow-visible font-mono text-[12px]"
			role="img"
			viewBox={`0 0 ${W} 282`}
		>
			<text className="fill-muted-foreground tracking-widest" x="16" y={PAGE + 4}>
				THE PAGE
			</text>
			<text className="fill-muted-foreground" x="16" y={PAGE + 20}>
				useOptimistic
			</text>
			<text className="fill-muted-foreground tracking-widest" x="16" y={SERVER + 4}>
				SERVER
			</text>
			<text className="fill-muted-foreground" x="16" y={SERVER + 20}>
				the action
			</text>
			<line className="stroke-border" strokeWidth="2" x1={X0} x2={X1} y1={PAGE} y2={PAGE} />
			<line className="stroke-border" strokeWidth="2" x1={X0} x2={X1} y1={SERVER} y2={SERVER} />

			{/* Each check: the shot goes down at once, the answer comes back up when the action returns. */}
			{checks.map(({ from, to }, i) => {
				const answer = String(to?.data.call ?? "");
				// The guess this shot put up: the first score shown after it, by position like `seen`.
				const after = from ? trace.events.indexOf(from) : -1;
				const guessed = shown.find((e) => trace.events.indexOf(e) > after);
				const rejected = to?.data.score !== guessed?.data.score;

				return (
					<g key={from?.type ?? i}>
						<g className={fade(seen(from))}>
							<rect
								className="fill-(--score-official)/50"
								height="8"
								rx="4"
								width={Math.max(x(to?.t ?? 0) - x(from?.t ?? 0), 1)}
								x={x(from?.t ?? 0)}
								y={SERVER - 4}
							/>
							<text className="fill-muted-foreground" x={x(from?.t ?? 0) + 6} y={SERVER + 22}>
								checks the shot
							</text>
						</g>
						<g className={fade(seen(to))}>
							<line
								className="stroke-(--score-official)"
								strokeDasharray="3 3"
								x1={x(to?.t ?? 0)}
								x2={x(to?.t ?? 0)}
								y1={SERVER - 6}
								y2={PAGE + 6}
							/>
							<text
								className={rejected ? "fill-destructive" : "fill-foreground"}
								textAnchor="end"
								x={x(to?.t ?? 0) - 6}
								y={SERVER - 26}
							>
								{answer}
							</text>
							<text
								className="fill-muted-foreground"
								textAnchor="end"
								x={x(to?.t ?? 0) - 6}
								y={SERVER - 12}
							>
								{ms(to?.t ?? 0)}
							</text>
						</g>
					</g>
				);
			})}

			{/* The score on the page: a guess (dashed) until the server's answer makes it official. */}
			{shown.map((e, i) => {
				const guess = e.data.pending === true;
				const cx = chipX[i] ?? x(e.t);
				// Alternate above and below, so two changes a few ms apart stay readable.
				const above = i % 2 === 0;

				return (
					<g className={fade(seen(e))} key={`${e.type}-${e.t}`}>
						<rect
							className={guess ? "fill-(--score-guess)" : "fill-(--score-official)"}
							height="22"
							rx="6"
							stroke={guess ? "var(--score-guess-line)" : "none"}
							strokeDasharray={guess ? "3 2" : undefined}
							width="26"
							x={cx - 13}
							y={PAGE - 11}
						/>
						<text
							className={guess ? "fill-[#181811]" : "fill-card"}
							textAnchor="middle"
							x={cx}
							y={PAGE + 4}
						>
							{String(e.data.score)}
						</text>
						<text
							className="fill-muted-foreground"
							textAnchor="middle"
							x={cx}
							y={above ? PAGE - 18 : PAGE + 28}
						>
							{guess ? "guess" : "official"}
						</text>
					</g>
				);
			})}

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
			<g className={move} style={{ ...ease, transform: `translateX(${x(now)}px)` }}>
				<line
					className="stroke-foreground/40"
					strokeDasharray="2 3"
					x1="0"
					x2="0"
					y1="40"
					y2={AXIS}
				/>
				<rect className="fill-foreground" height="16" rx="8" width="64" x="-32" y={AXIS + 26} />
				<text className="fill-background" textAnchor="middle" y={AXIS + 37.5}>
					{ms(now)}
				</text>
			</g>
		</svg>
	);
}
