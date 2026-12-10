"use client";

import * as k from "@workspace/iso-kit";
import { type CSSProperties, type ReactNode, useEffect, useMemo, useState } from "react";
import { STOPS, type StopId, when } from "@/lib/factory";
import { ARMS, art, at, CARRIAGE, CRATE_AT, H, LAMPS, LEARN, P, PICK_AT, W } from "./geometry";

// The line in travel order, the shelf last. Retest and Report run beside it.
const LINE = ["intake", "triage", "confirm", "draft", "ci", "merge", "ship", "shelf"] as const;
type Spot = (typeof LINE)[number];
const at3 = (spot: Spot) => CRATE_AT[spot] ?? [0, 0, 0];
const START = at3("intake");
const MOVE = 900; // ms from one Stop to the next
const DWELL: Record<Spot, number> = {
	intake: 1600,
	triage: 1800,
	confirm: 2600,
	draft: 2400,
	ci: 2200,
	merge: 2600,
	ship: 1600,
	shelf: 2200,
};
const VIEW = { x: 0, y: 0, w: W, h: H };

const along = ([x, y, z]: k.Point3) => {
	const [dx, dy] = k.axisVector(P, [x - START[0], y - START[1], z - START[2]]);

	return `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px)`;
};

const html = (markup: string) => ({ __html: markup });
const ease = "cubic-bezier(0.77, 0, 0.175, 1)";
const motion = "motion-reduce:transition-none";
const fade = (on: boolean, delay = 0): CSSProperties => ({
	opacity: on ? 1 : 0,
	transition: `opacity 300ms ease ${on ? delay : 0}ms`,
});

const swap = (on: boolean, arriving: boolean): CSSProperties => ({
	opacity: on ? 1 : 0,
	transition: `opacity 300ms ease ${arriving ? MOVE : 0}ms`,
});

// The Retest carriage visits each slot of the shelf in turn: one Retest per Experiment.
const slide = (dx: number) => {
	const [x, y] = k.axisVector(P, [dx, 0, 0]);

	return `translate(${x.toFixed(2)}px,${y.toFixed(2)}px)`;
};

// One colour per kind of content: teal Source, yellow draft, olive lessons. Shared with the legend.
const TINT_CSS = `
.iso{--fx-source:#00696c;--fx-learn:#7a785f;--fx-draft:var(--primary);--fx-draft-line:color-mix(in oklab,var(--primary) 55%,#000)}
.dark .iso{--fx-source:#7dd5d7;--fx-learn:#cbc998;--fx-draft-line:var(--primary)}
.fx-source{--tint:var(--fx-source);--tint-line:var(--fx-source)}
.fx-draft{--tint:var(--fx-draft);--tint-line:var(--fx-draft-line)}
.fx-source,.fx-draft{
  --anatomy-paper:color-mix(in oklab,var(--tint) 14%,var(--anatomy-card));--anatomy-face:var(--anatomy-paper);
  --anatomy-top:color-mix(in oklab,var(--tint) 30%,var(--anatomy-card));--anatomy-lit-top:var(--anatomy-top);
  --anatomy-shade-0:color-mix(in oklab,var(--tint) 46%,var(--anatomy-card));--anatomy-shade-1:color-mix(in oklab,var(--tint) 40%,var(--anatomy-card));
  --anatomy-shade-2:color-mix(in oklab,var(--tint) 34%,var(--anatomy-card));--anatomy-shade-3:color-mix(in oklab,var(--tint) 28%,var(--anatomy-card));
  --anatomy-lit-shade:var(--anatomy-shade-1);
  --anatomy-hi:var(--tint-line);--anatomy-mid:var(--tint-line);--anatomy-lo:color-mix(in oklab,var(--tint-line) 60%,var(--anatomy-card));--anatomy-lit:var(--tint-line)}
.fx-learn{fill:none;stroke:var(--fx-learn);stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke;stroke-dasharray:3 9}
.fx-learn[data-on]{animation:fx-flow 1.6s linear 2}
@keyframes fx-flow{from{stroke-dashoffset:48}to{stroke-dashoffset:0}}
.fx-carriage{animation:fx-retest 12s ${ease} infinite}
@keyframes fx-retest{${[0, 24, 48, 72, 96, 72, 48, 24]
	.map((dx, i) => `${(i * 12.5).toFixed(1)}%{transform:${slide(dx)}}`)
	.join("")}100%{transform:${slide(0)}}}
.fx-pick{fill:transparent;cursor:pointer;outline:none}
.fx-pick:focus-visible{stroke:var(--ring);stroke-width:1.5;vector-effect:non-scaling-stroke}
@media (prefers-reduced-motion:reduce){.fx-carriage,.fx-learn[data-on]{animation:none}}`;

/**
 * The Factory as a factory floor. One crate, a Source, rides the line: Intake drops it, Triage tags it,
 * you stamp it at the first Gate, Draft turns it into a pull request, CI tests it, you stamp it again,
 * and Ship puts it on the shelf with the live Experiments. Lessons from both Gates flow back under the floor.
 */
export function FactoryScene({ experiments }: { experiments: number }) {
	const ART = useMemo(() => art(experiments), [experiments]);
	const [stage, setStage] = useState(0);
	const [picked, setPicked] = useState<StopId | null>(null);
	const spot = LINE[stage] ?? "intake";

	// The tour: the crate moves on by itself, and holds still while a Stop is picked or motion is reduced.
	useEffect(() => {
		if (picked || matchMedia("(prefers-reduced-motion: reduce)").matches) {
			return;
		}

		const next = setTimeout(() => setStage((s) => (s + 1) % LINE.length), DWELL[spot] + MOVE);

		return () => clearTimeout(next);
	}, [spot, picked]);

	const pick = (id: StopId | null) => {
		setPicked(id);
		const i = LINE.findIndex((spot) => spot === id);

		if (i >= 0) {
			setStage(i);
		}
	};

	const shown = picked ?? (spot === "shelf" ? null : spot);
	const s = STOPS.find((stop) => stop.id === shown);
	const readout = s
		? `${s.name} · ${when(s)}`
		: `On the shelf · ${experiments} Experiment${experiments === 1 ? "" : "s"} live`;
	const past = (id: Spot) => stage > LINE.indexOf(id);
	const lit = stage >= LINE.indexOf("ci") && stage < LINE.indexOf("shelf");

	return (
		<figure className="iso flex w-full max-w-[80rem] flex-col items-center gap-6">
			<style href="factory-iso" precedence="default">
				{k.ISO_CSS + TINT_CSS}
			</style>
			<div className="iso-plate w-full">
				<div aria-hidden="true" className="iso-plate-corners">
					<span className="iso-plate-corner" data-corner="fig">
						Fig 1
					</span>
					<span className="iso-plate-corner" data-corner="title">
						One Source, start to shelf
					</span>
					<span className="iso-plate-corner" data-corner="hint">
						Hover or tab to a Station
					</span>
					<span className="iso-plate-corner" data-corner="readout">
						{readout}
					</span>
				</div>
				<svg
					aria-label="A factory floor. A crate rides an L-shaped line from Intake through Triage, a Gate where you stamp it, Draft, CI, a second Gate and Ship, onto a shelf of live Experiments. A gantry over the shelf retests them, and a board on the wall reports the week."
					className="iso-svg"
					role="img"
					viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
				>
					<g dangerouslySetInnerHTML={html(ART.under)} />
					<path
						className="fx-learn"
						d={LEARN.toTriage}
						data-on={stage === 3 ? "" : undefined}
						key={`t${stage === 3}`}
					/>
					<path
						className="fx-learn"
						d={LEARN.toDraft}
						data-on={stage === 6 ? "" : undefined}
						key={`d${stage === 6}`}
					/>
					<g dangerouslySetInnerHTML={html(ART.back)} />
					<g
						className={motion}
						style={{
							transform: along(at3(spot)),
							transition: stage === 0 ? "none" : `transform ${MOVE}ms ${ease}`,
						}}
					>
						{/* At Draft, the Source turns into a pull request once it has arrived. */}
						<g
							className={`fx-source ${motion}`}
							style={swap(stage < 3, stage === 3)}
							dangerouslySetInnerHTML={html(ART.crate.source)}
						/>
						<g
							className={`fx-draft ${motion}`}
							style={swap(stage >= 3, stage === 3)}
							dangerouslySetInnerHTML={html(ART.crate.draft)}
						/>
					</g>
					<g dangerouslySetInnerHTML={html(ART.front)} />
					{LAMPS.map(([x, y], i) => (
						<circle
							className={motion}
							cx={x}
							cy={y}
							fill={lit ? "var(--fx-source)" : "var(--anatomy-lo)"}
							key={x}
							r="0.9"
							style={{ transition: `fill 200ms ease ${lit && stage === 4 ? MOVE + i * 300 : 0}ms` }}
						/>
					))}
					<Gate arms={ARMS.confirm} open={past("confirm")} you={ART.you.confirm} />
					<Gate arms={ARMS.merge} open={past("merge")} you={ART.you.merge} />
					<g dangerouslySetInnerHTML={html(ART.gantry)} />
					<g className="fx-carriage" dangerouslySetInnerHTML={html(CARRIAGE)} />
					{STOPS.map((stop) => {
						const [x, y] = at(...PICK_AT[stop.id]);

						return (
							<circle
								aria-label={`${stop.name}, ${when(stop)}: ${stop.does}`}
								className="fx-pick"
								cx={x}
								cy={y}
								key={stop.id}
								onBlur={() => pick(null)}
								onClick={() => pick(stop.id)}
								onFocus={() => pick(stop.id)}
								onPointerEnter={() => pick(stop.id)}
								onPointerLeave={() => pick(null)}
								r="17"
								role="button"
								tabIndex={0}
							/>
						);
					})}
				</svg>
			</div>
			<figcaption className="iso-legend">
				<span className="iso-keys">
					<Key color="var(--fx-source)">Source: a release worth a look</Key>
					<Key color="var(--fx-draft)">Draft: the Experiment, as a pull request</Key>
					<Key color="var(--fx-learn)">
						Lessons: your reasons and reviews, back to Triage and Draft
					</Key>
				</span>
				<span className="iso-caption">
					Each Station is one scheduled job; the crate waits at each Gate until you stamp it.
				</span>
			</figcaption>
		</figure>
	);
}

/** A Gate: you beside a barrier across the belt, which lifts once the crate is stamped. */
function Gate({
	arms,
	open,
	you,
}: {
	arms: { open: string; closed: string };
	open: boolean;
	you: string;
}) {
	return (
		<>
			<g className={motion} style={fade(!open)} dangerouslySetInnerHTML={html(arms.closed)} />
			<g className={motion} style={fade(open)} dangerouslySetInnerHTML={html(arms.open)} />
			<g dangerouslySetInnerHTML={html(you)} />
		</>
	);
}

function Key({ color, children }: { color: string; children: ReactNode }) {
	return (
		<span className="iso-key">
			<span aria-hidden className="size-2.5 shrink-0 rounded-sm" style={{ background: color }} />
			{children}
		</span>
	);
}
