"use client";

import type { TraceEvent, VisualizationProps } from "@workspace/trace";
import type { CSSProperties } from "react";
import { ms } from "./story";

// Drawing units of the viewBox. Time runs left to right: Browser on top, then the Server, then one
// lane per after() chore.
const W = 560;
const X0 = 150;
const X1 = W - 20;
const BROWSER = 50;
const SERVER = 115;
const CHORES = { email: 175, visit: 215 };
const AXIS = 250;

// Transitions, not keyframes: stepping quickly retargets the motion instead of queueing it.
const move = "transition-[transform,opacity] duration-500 motion-reduce:transition-none";
const ease = { transitionTimingFunction: "cubic-bezier(0.77, 0, 0.175, 1)" };
const at = (x: number, y: number): CSSProperties => ({
	...ease,
	transform: `translate(${x}px, ${y}px)`,
});

/**
 * The Technical view: a swimlane of one order. The response crosses to the browser at once; the two
 * after() chores start only then, each in its own lane, while the visitor already has the answer.
 */
export default function Swimlane({ trace, step }: VisualizationProps) {
	const find = (type: string) => trace.events.find((e) => e.type === type);
	const response = find("response-received");
	const visit = find("visit-counted");
	const email = find("email-sent");
	const end = trace.events.at(-1)?.t ?? 0;
	const now = trace.events[step.at]?.t ?? 0;
	// ponytail: the axis never shrinks below 750 ms, so a slower Run visibly lands further right.
	const domain = Math.max(750, Math.ceil(end / 250) * 250);
	const x = (t: number) => X0 + (t / domain) * (X1 - X0);
	const ticks = Array.from({ length: domain / 250 + 1 }, (_, i) => i * 250);

	const responseT = response?.t ?? 0;
	const visitT = visit?.t ?? end;
	const emailT = email?.t ?? end;
	// By position, not time: two events can share a timestamp, and Steps anchor on positions.
	const seen = (e?: TraceEvent) => e !== undefined && trace.events.indexOf(e) <= step.at;
	const answered = seen(response);
	// Safe: `order` stays `unknown` until the next line checks it is a string.
	const body = response?.data.body as { order?: unknown } | undefined;
	const confirmed = typeof body?.order === "string" ? body.order : "";
	const url = String(trace.events[0]?.data.url ?? "");

	return (
		<svg
			aria-label={`Timeline of one order: the response reaches the browser at ${ms(responseT)}. Only then do the after() chores run: the visit is counted at ${ms(visitT)} and the email sent at ${ms(emailT)}.`}
			className="w-full max-w-[44rem] min-w-0 overflow-visible font-mono text-[12px]"
			role="img"
			viewBox={`0 0 ${W} 296`}
		>
			{/* Lanes */}
			<text className="fill-muted-foreground tracking-widest" x="16" y={BROWSER + 4}>
				BROWSER
			</text>
			<text className="fill-muted-foreground tracking-widest" x="16" y={SERVER + 4}>
				SERVER
			</text>
			<text className="fill-muted-foreground tracking-widest" x="16" y={CHORES.email - 22}>
				AFTER()
			</text>
			<text className="fill-muted-foreground" x="16" y={CHORES.email + 4}>
				email
			</text>
			<text className="fill-muted-foreground" x="16" y={CHORES.visit + 4}>
				visit count
			</text>
			{[BROWSER, SERVER, CHORES.email, CHORES.visit].map((y) => (
				<line className="stroke-border" key={y} strokeWidth="2" x1={X0} x2={X1} y1={y} y2={y} />
			))}

			{/* The request, sent at 0. */}
			<path
				className="fill-none stroke-muted-foreground"
				d={`M${X0 - 14} ${BROWSER + 8} V ${SERVER - 10} m -4 -6 l 4 6 l 4 -6`}
				strokeWidth="1.5"
			/>
			<text
				className="fill-muted-foreground"
				textAnchor="end"
				x={X0 - 22}
				y={(BROWSER + SERVER) / 2 + 4}
			>
				{url.replace(/^\w+\s+/, "") || "/"}
			</text>

			{/* The moment the response is finished: after() starts its chores here. */}
			<line
				className="stroke-foreground/30"
				strokeDasharray="3 3"
				x1={x(responseT)}
				x2={x(responseT)}
				y1={BROWSER - 20}
				y2={AXIS}
			/>

			{/* Once answered, the visitor has the order: nothing in the browser waits for the chores. */}
			<Bar
				className="fill-(--desk-response)/50"
				from={x(responseT)}
				now={x(now)}
				to={x(Math.max(end, responseT))}
				y={BROWSER}
			/>
			<text
				className={`fill-muted-foreground ${move}`}
				opacity={answered ? 1 : 0}
				style={ease}
				x={x(responseT) + 80}
				y={BROWSER - 12}
			>
				the visitor has the answer
			</text>

			<Bar
				className="fill-(--desk-after-line)/70"
				from={x(responseT)}
				now={x(now)}
				to={x(emailT)}
				y={CHORES.email}
			/>
			<Bar
				className="fill-(--desk-after-line)/70"
				from={x(responseT)}
				now={x(now)}
				to={x(visitT)}
				y={CHORES.visit}
			/>
			<Done on={seen(email)} t={emailT} x={x(emailT)} y={CHORES.email} />
			<Done on={seen(visit)} t={visitT} x={x(visitT)} y={CHORES.visit} />

			{/* The response: made on the server, it crosses to the browser when the route returns. */}
			{/* The route itself: it returns at once, before either chore. */}
			<text className="fill-muted-foreground" x={x(responseT) + 80} y={SERVER - 12}>
				returns Response.json
			</text>
			{/* Faint on the server until its Step, where it crosses. */}
			<g
				className={move}
				opacity={answered ? 1 : 0.35}
				style={at(x(responseT) + 26, answered ? BROWSER : SERVER)}
			>
				<rect className="fill-(--desk-response)" height="22" rx="7" width="84" x="-42" y="-11" />
				<text className="fill-card" textAnchor="middle" y="4">
					{confirmed || "response"}
				</text>
				<text
					className={`fill-foreground transition-opacity duration-200 motion-reduce:transition-none ${answered ? "opacity-100" : "opacity-0"}`}
					textAnchor="middle"
					y="-18"
				>
					{ms(responseT)}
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
			<g className={move} style={at(x(now), 0)}>
				<line
					className="stroke-foreground/40"
					strokeDasharray="2 3"
					x1="0"
					x2="0"
					y1="30"
					y2={AXIS}
				/>
				<rect className="fill-foreground" height="16" rx="8" width="56" x="-28" y={AXIS + 26} />
				<text className="fill-background" textAnchor="middle" y={AXIS + 37.5}>
					{ms(now)}
				</text>
			</g>
		</svg>
	);
}

/** A span of time, drawn faint in full and solid up to the playhead. */
function Bar(props: { from: number; to: number; now: number; y: number; className: string }) {
	const { from, to, now, y, className } = props;
	const width = Math.max(to - from, 1);
	const shown = Math.min(Math.max((now - from) / width, 0), 1);

	return (
		<g className={className}>
			<rect height="8" opacity="0.25" rx="4" width={width} x={from} y={y - 4} />
			<rect
				className={move}
				height="8"
				rx="4"
				style={{ ...ease, transform: `scaleX(${shown})`, transformOrigin: `${from}px 0` }}
				width={width}
				x={from}
				y={y - 4}
			/>
		</g>
	);
}

/** A chore's end: a tick and its time, once the Trace has reached it. */
function Done({ on, t, x, y }: { on: boolean; t: number; x: number; y: number }) {
	return (
		<g
			className={`transition-opacity duration-300 motion-reduce:transition-none ${on ? "opacity-100" : "opacity-0"}`}
		>
			<circle className="fill-(--desk-after) stroke-(--desk-after-line)" cx={x} cy={y} r="7" />
			<path
				className="fill-none stroke-[#181811]"
				d={`M${x - 3} ${y} l2 2.5 l4 -5`}
				strokeWidth="1.6"
			/>
			<text className="fill-foreground" x={x + 12} y={y + 4}>
				{ms(t)}
			</text>
		</g>
	);
}
