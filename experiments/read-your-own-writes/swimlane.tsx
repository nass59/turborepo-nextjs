"use client";

import type { TraceEvent, VisualizationProps } from "@workspace/trace";
import { ms } from "./story";

// Drawing units of the viewBox. Two sign-ups, one lane each, on one axis: the time since that sign-up.
const W = 560;
const X0 = 150;
const X1 = W - 30;
const CHESS = 80;
const DRAMA = 180;
const AXIS = 240;

const fade = (on: boolean) =>
	`transition-opacity duration-300 motion-reduce:transition-none ${on ? "opacity-100" : "opacity-0"}`;

/**
 * The Technical view: the two sign-ups side by side, each timed from its own Server Action call.
 * revalidateTag answers at once, and the next read still gets the old copy. updateTag copies a fresh one
 * before answering, so the next read has the new name.
 */
export default function Swimlane({ trace, step }: VisualizationProps) {
	const find = (type: string) => trace.events.find((e) => e.type === type);
	// By position, not time: two events can share a timestamp, and Steps anchor on positions.
	const seen = (e?: TraceEvent) => e !== undefined && trace.events.indexOf(e) <= step.at;
	const chessSent = find("chess-sent");
	const chessAnswer = find("chess-answered");
	const stale = find("stale-read");
	const refreshed = find("refreshed");
	const dramaSent = find("drama-sent");
	const dramaAnswer = find("drama-answered");
	const fresh = find("fresh-read");
	const name = String(chessSent?.data.name ?? "");
	// Each lane's clock starts at its own sign-up.
	const since = (e: TraceEvent | undefined, sent: TraceEvent | undefined) =>
		(e?.t ?? 0) - (sent?.t ?? 0);
	const chess = {
		answer: since(chessAnswer, chessSent),
		stale: since(stale, chessSent),
		refreshed: since(refreshed, chessSent),
	};
	const drama = { answer: since(dramaAnswer, dramaSent), fresh: since(fresh, dramaSent) };
	const longest = Math.max(chess.refreshed, drama.fresh);
	// ponytail: the axis never shrinks below 750 ms, so a slower Run visibly lands further right.
	const domain = Math.max(750, Math.ceil(longest / 250) * 250);
	const x = (t: number) => X0 + (t / domain) * (X1 - X0);
	const ticks = Array.from({ length: domain / 250 + 1 }, (_, i) => i * 250);

	return (
		<svg
			aria-label={`Two sign-ups compared, each timed from its Server Action. revalidateTag answers in ${ms(chess.answer)}, the next read gets the old list, and the new one arrives ${ms(chess.refreshed)} after the sign-up. updateTag answers in ${ms(drama.answer)} and the next read has ${name} on it.`}
			className="w-full max-w-[44rem] min-w-0 overflow-visible font-mono text-[12px]"
			role="img"
			viewBox={`0 0 ${W} 286`}
		>
			<Lane label="CHESS" fn="revalidateTag" y={CHESS} />
			<Lane label="DRAMA" fn="updateTag" y={DRAMA} />

			{/* Chess: answered at once; the old copy is read, then copied anew in the background (faint until it lands). */}
			<g className={fade(seen(chessAnswer))}>
				<Mark className="fill-foreground" x={x(chess.answer)} y={CHESS} />
				<text className="fill-foreground" x={x(chess.answer) + 8} y={CHESS - 12}>
					answered · {ms(chess.answer)}
				</text>
			</g>
			<g className={fade(seen(stale))}>
				<rect
					className={`fill-(--ryow-register) transition-opacity duration-300 ${seen(refreshed) ? "opacity-60" : "opacity-25"}`}
					height="8"
					rx="4"
					width={Math.max(x(chess.refreshed) - x(chess.stale), 1)}
					x={x(chess.stale)}
					y={CHESS - 4}
				/>
				<Mark className="fill-(--ryow-old)" x={x(chess.stale)} y={CHESS} />
				<text className="fill-(--ryow-old)" x={x(chess.stale) + 8} y={CHESS + 22}>
					next read: the old list, without {name}
				</text>
			</g>
			<g className={fade(seen(refreshed))}>
				<Mark className="fill-(--ryow-yours)" x={x(chess.refreshed)} y={CHESS} />
				<text
					className="fill-foreground"
					textAnchor="end"
					x={x(chess.refreshed) - 8}
					y={CHESS - 12}
				>
					new copy · {ms(chess.refreshed)}
				</text>
			</g>

			{/* Drama: a fresh copy is made before the answer, so the next read has the name. */}
			<g className={fade(seen(dramaAnswer))}>
				<rect
					className="fill-(--ryow-register)/60"
					height="8"
					rx="4"
					width={Math.max(x(drama.answer) - X0, 1)}
					x={X0}
					y={DRAMA - 4}
				/>
				<text className="fill-muted-foreground" x={X0 + 8} y={DRAMA + 22}>
					copies a fresh list before answering
				</text>
				<Mark className="fill-foreground" x={x(drama.answer)} y={DRAMA} />
				<text className="fill-foreground" textAnchor="end" x={x(drama.answer) - 8} y={DRAMA - 12}>
					answered · {ms(drama.answer)}
				</text>
			</g>
			<g className={fade(seen(fresh))}>
				<Mark className="fill-(--ryow-yours)" x={x(drama.fresh)} y={DRAMA} />
				<text className="fill-foreground" textAnchor="end" x={X1} y={DRAMA + 38}>
					next read: {name} is on it · {ms(drama.fresh)}
				</text>
			</g>

			{/* Time axis: since each sign-up. */}
			{ticks.map((t) => (
				<g key={t}>
					<line className="stroke-border" x1={x(t)} x2={x(t)} y1={AXIS} y2={AXIS + 6} />
					<text className="fill-muted-foreground" textAnchor="middle" x={x(t)} y={AXIS + 20}>
						{t}
					</text>
				</g>
			))}
			<line className="stroke-border" x1={X0} x2={X1} y1={AXIS} y2={AXIS} />
			<text className="fill-muted-foreground" textAnchor="middle" x={(X0 + X1) / 2} y={AXIS + 40}>
				ms since the sign-up
			</text>
		</svg>
	);
}

/** One sign-up's lane: the club and the function its Server Action calls. */
function Lane({ label, fn, y }: { label: string; fn: string; y: number }) {
	return (
		<g>
			<text className="fill-muted-foreground tracking-widest" x="16" y={y + 4}>
				{label}
			</text>
			<text className="fill-muted-foreground" x="16" y={y + 20}>
				{fn}
			</text>
			<line className="stroke-border" strokeWidth="2" x1={X0} x2={X1} y1={y} y2={y} />
		</g>
	);
}

/** A moment on a lane. */
function Mark({ className, x, y }: { className: string; x: number; y: number }) {
	return (
		<circle className={`${className} stroke-background`} cx={x} cy={y} r="6" strokeWidth="2" />
	);
}
