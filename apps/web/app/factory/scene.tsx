"use client";

import * as k from "@workspace/iso-kit";
import {
	type CSSProperties,
	type ReactNode,
	useEffect,
	useMemo,
	useState,
	useSyncExternalStore,
} from "react";
import { siteConfig } from "@/config/site";
import { type Stop, STOPS, type StopId, type Tool, when } from "@/lib/factory";
import type { Prop, PropId } from "@/lib/factory-library";
import {
	ARMS,
	art,
	at,
	CARRIAGE,
	CLOCK,
	CLOCK_AT,
	CRATE_AT,
	DRAFT_WRIST,
	H,
	LAMP,
	LAMPS,
	LEARN,
	P,
	PICK_AT,
	PROP_AT,
	SHELF_SLOTS,
	TRIAGE_STAMP,
	W,
} from "./geometry";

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
const fade = (on: boolean, delay = 0): CSSProperties => ({
	opacity: on ? 1 : 0,
	transition: `opacity 300ms ease ${on ? delay : 0}ms`,
});

// Reduced motion: the tour doesn't play and nothing glides, picking a Station included.
const REDUCED = "(prefers-reduced-motion: reduce)";
const onReducedChange = (change: () => void) => {
	const query = matchMedia(REDUCED);
	query.addEventListener("change", change);

	return () => query.removeEventListener("change", change);
};

const useReducedMotion = () =>
	useSyncExternalStore(
		onReducedChange,
		() => matchMedia(REDUCED).matches,
		() => false,
	);

// Where an HTML element sits over the scene, as a share of the figure.
const pin = ([x, y, z]: k.Point3): CSSProperties => {
	const [px, py] = at(x, y, z);

	return { left: `${((px - VIEW.x) / VIEW.w) * 100}%`, top: `${((py - VIEW.y) / VIEW.h) * 100}%` };
};

const swap = (on: boolean, arriving: boolean): CSSProperties => ({
	opacity: on ? 1 : 0,
	transition: `opacity 300ms ease ${arriving ? MOVE : 0}ms`,
});

// Up the screen by a world height, for the machines' moves.
const rise = (dz: number) => {
	const [x, y] = k.axisVector(P, [0, 0, dz]);

	return `translate(${x.toFixed(2)}px,${y.toFixed(2)}px)`;
};

// Along the gantry by a world distance, for the Retest carriage.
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
.fx-drop{animation:fx-drop 520ms cubic-bezier(0.5,0,0.9,0.6) both}
@keyframes fx-drop{from{transform:${rise(16)};opacity:0}30%{opacity:1}to{transform:none}}
.fx-press{animation:fx-press 520ms ease-in-out ${MOVE}ms 2}
@keyframes fx-press{40%{transform:${rise(-3.6)}}}
.fx-work{animation:fx-work 700ms ease-in-out ${MOVE}ms 3}
@keyframes fx-work{50%{transform:${rise(-4)}}}
.fx-pick{fill:transparent;cursor:pointer;outline:none}
.fx-pick:focus-visible{stroke:var(--ring);stroke-width:1.5;vector-effect:non-scaling-stroke}
@media (prefers-reduced-motion:reduce){.fx-drop,.fx-press,.fx-work,.fx-learn[data-on]{animation:none}}`;

/**
 * The Factory as a factory floor. One crate, a Source, rides the line: Intake drops it, Triage tags it,
 * you stamp it at the first Gate, Draft turns it into a pull request, CI tests it, you stamp it again,
 * and Ship puts it on the shelf with the live Experiments. Lessons from both Gates flow back under the floor.
 */
export function FactoryScene({ experiments, library }: { experiments: number; library: Prop[] }) {
	const books = (id: PropId) => library.find((prop) => prop.id === id)?.items.length ?? 0;
	const ART = useMemo(
		() => art(experiments, books("skills"), books("rules")),
		[experiments, library],
	);
	const reduced = useReducedMotion();
	const [stage, setStage] = useState(0);
	// A click or Enter pins a Station until "Resume the tour"; a hover only previews it.
	const [held, setHeld] = useState<Pick | null>(null);
	const [hover, setHover] = useState<Pick | null>(null);
	const retest = useRetest(ART.top.length, reduced);
	const now = useNow();
	const spot = LINE[stage] ?? "intake";
	const atGate = spot === "confirm" || spot === "merge";

	// The tour moves the crate on by itself between Stations. At a Gate it waits for a stamp.
	useEffect(() => {
		if (held || hover || reduced || atGate) {
			return;
		}

		const next = setTimeout(() => setStage((s) => (s + 1) % LINE.length), DWELL[spot] + MOVE);

		return () => clearTimeout(next);
	}, [spot, held, hover, reduced, atGate]);

	const hold = (id: Pick) => {
		setHeld(id);
		const i = LINE.findIndex((spot) => spot === id);

		if (i >= 0) {
			setStage(i);
		}
	};

	const stamp = () => {
		setHeld(null);
		setStage((s) => s + 1);
	};

	const still = (style: CSSProperties): CSSProperties =>
		reduced ? { ...style, transition: "none" } : style;

	const shown = hover ?? held ?? (spot === "shelf" ? null : spot);
	const s = STOPS.find((stop) => stop.id === shown);
	const prop = library.find((item) => item.id === shown);
	const onSite = `${experiments} Experiment${experiments === 1 ? "" : "s"} on the site`;
	const readout = s
		? `${s.name} · ${when(s)}`
		: prop
			? `${prop.name} · ${prop.items.length} in the repo`
			: shown === "clock"
				? `The day clock · ${now ? utc(now) : "UTC"}`
				: `On the shelf · ${onSite}`;
	const past = (id: Spot) => stage > LINE.indexOf(id);
	const lit = stage >= LINE.indexOf("ci") && stage < LINE.indexOf("shelf");

	return (
		<figure className="iso flex w-full flex-col items-center gap-6">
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
						Hover to preview, click to pin
					</span>
					<span className="iso-plate-corner" data-corner="readout">
						{readout}
					</span>
				</div>
				<div className="@container">
					<div className="grid gap-4 @4xl:grid-cols-[minmax(0,1fr)_20rem] @4xl:items-center">
						<div className="relative">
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
								<Clock now={now} />
								{ART.top.map(({ x, svg }, i) => (
									<g
										dangerouslySetInnerHTML={html(svg)}
										key={x}
										style={still({
											transform: retest.lifted && retest.slot === i ? rise(3) : "none",
											transition: "transform 300ms ease-out",
										})}
									/>
								))}
								<g
									className={spot === "triage" ? "fx-press" : undefined}
									dangerouslySetInnerHTML={html(TRIAGE_STAMP)}
									key={`stamp-${spot === "triage"}`}
								/>
								<g
									className={spot === "draft" ? "fx-work" : undefined}
									dangerouslySetInnerHTML={html(DRAFT_WRIST)}
									key={`wrist-${spot === "draft"}`}
								/>
								<g
									style={{
										transform: along(at3(spot)),
										transition: stage === 0 || reduced ? "none" : `transform ${MOVE}ms ${ease}`,
									}}
								>
									{/* Intake drops each new Source onto the belt; at Draft it turns into a pull request. */}
									<g className={stage === 0 ? "fx-drop" : undefined} key={`drop-${stage === 0}`}>
										<g
											className="fx-source"
											style={still(swap(stage < 3, stage === 3))}
											dangerouslySetInnerHTML={html(ART.crate.source)}
										/>
										<g
											className="fx-draft"
											style={still(swap(stage >= 3, stage === 3))}
											dangerouslySetInnerHTML={html(ART.crate.draft)}
										/>
									</g>
								</g>
								<g dangerouslySetInnerHTML={html(ART.front)} />
								<g dangerouslySetInnerHTML={html(spot === "ship" ? LAMP.ship.on : LAMP.ship.off)} />
								{LAMPS.map(([x, y], i) => (
									<circle
										cx={x}
										cy={y}
										fill={lit ? "var(--fx-source)" : "var(--anatomy-lo)"}
										key={x}
										r="0.9"
										style={still({
											transition: `fill 200ms ease ${lit && stage === 4 ? MOVE + i * 300 : 0}ms`,
										})}
									/>
								))}
								<Gate
									arms={ARMS.confirm}
									open={past("confirm")}
									still={still}
									you={ART.you.confirm}
								/>
								<Gate arms={ARMS.merge} open={past("merge")} still={still} you={ART.you.merge} />
								<g dangerouslySetInnerHTML={html(ART.gantry)} />
								<g
									dangerouslySetInnerHTML={html(retest.lifted ? LAMP.retest.on : LAMP.retest.off)}
								/>
								<g
									dangerouslySetInnerHTML={html(CARRIAGE)}
									style={still({
										transform: slide((ART.top[retest.slot]?.x ?? 44) - 44),
										transition: `transform ${MOVE}ms ${ease}`,
									})}
								/>
								{library.map((item) => (
									<Picker
										hold={hold}
										hover={setHover}
										id={item.id}
										key={item.id}
										label={`${item.name}: ${item.does}`}
										point={PROP_AT[item.id]}
									/>
								))}
								<Picker
									hold={hold}
									hover={setHover}
									id="clock"
									label="The day clock: when each Station runs, in UTC."
									point={PROP_AT.clock}
								/>
								{STOPS.map((stop) => (
									<Picker
										hold={hold}
										hover={setHover}
										id={stop.id}
										key={stop.id}
										label={`${stop.name}, ${when(stop)}: ${stop.does}`}
										point={PICK_AT[stop.id]}
									/>
								))}
							</svg>
							{/* Labels: HTML over the figure, so the names stay readable at any size. */}
							{/* At the Gate where the crate waits, the Stamp button takes the Gate's label place. */}
							{STOPS.map((stop) =>
								stop.id === spot && atGate ? null : (
									<Label key={stop.id} on={stop.id === shown} stop={stop} />
								),
							)}
							{library.map((item) => (
								<Tag
									at={TAG_AT[item.id]}
									below={item.id === "context"}
									key={item.id}
									on={item.id === shown}
								>
									<span className="font-semibold">{item.name}</span>
									<span>{item.items.length}</span>
								</Tag>
							))}
							<Tag at={TAG_AT.clock} on={shown === "clock"}>
								<span className="font-semibold">Clock</span>
								<span>{now ? utc(now) : "UTC"}</span>
							</Tag>
							{retest.lifted && (
								<p
									className="-translate-x-1/2 -translate-y-full pointer-events-none absolute rounded-md border border-[#2ead33] bg-card px-1.5 text-[11px] text-foreground shadow-sm"
									style={pin([ART.top[retest.slot]?.x ?? 44, 79, 50])}
								>
									re-tested, auto-merge ✓
								</p>
							)}
							{/* At a Gate the crate waits for a stamp: here, the visitor is the maintainer. */}
							{atGate && (
								<button
									className="-translate-x-1/2 -translate-y-full absolute rounded-full border-2 border-foreground bg-primary px-3 py-1 font-semibold text-primary-foreground text-xs shadow-md outline-none transition-transform duration-150 ease-out hover:scale-105 focus-visible:ring-2 focus-visible:ring-ring active:scale-95 motion-reduce:transition-none"
									onClick={stamp}
									style={LABEL_AT[spot]}
									type="button"
								>
									Stamp it ✓
								</button>
							)}
							{experiments > SHELF_SLOTS && (
								<p
									className="-translate-x-1/2 pointer-events-none absolute rounded-md border bg-card px-1.5 text-[11px] text-muted-foreground"
									style={pin([150, 92, 0])}
								>
									+{experiments - SHELF_SLOTS} more
								</p>
							)}
						</div>
						{prop ? (
							<PropCard onResume={held ? () => setHeld(null) : null} prop={prop} />
						) : shown === "clock" ? (
							<ClockCard now={now} onResume={held ? () => setHeld(null) : null} />
						) : (
							<StationCard
								onResume={held ? () => setHeld(null) : null}
								onSite={onSite}
								onStamp={atGate && s?.id === spot ? stamp : null}
								stop={s}
							/>
						)}
					</div>
				</div>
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
					Each Station is one job; the crate waits at each Gate until someone stamps it. Here,
					that's you.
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
	still,
}: {
	arms: { open: string; closed: string };
	open: boolean;
	you: string;
	still: (style: CSSProperties) => CSSProperties;
}) {
	return (
		<>
			<g style={still(fade(!open))} dangerouslySetInnerHTML={html(arms.closed)} />
			<g style={still(fade(open))} dangerouslySetInnerHTML={html(arms.open)} />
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

// Each tool's own colour, on a small dot beside its name: the drawing keeps its three content colours.
const TOOL_COLOR: Record<Tool, string> = {
	"GitHub Actions": "#2088ff",
	"GitHub Issues": "#8250df",
	"Claude Code": "#d97757",
	"AI Gateway": "var(--foreground)",
	Turborepo: "#ff1e56",
	Vitest: "#6e9f18",
	Playwright: "#2ead33",
	Vercel: "var(--foreground)",
	"Next.js": "var(--foreground)",
	Redis: "#dc382d",
	You: "var(--primary)",
};

// Where each label sits: above its machine, as a share of the figure.
const LABEL_AT = Object.fromEntries(
	STOPS.map((stop) => {
		const [x, y, z] = PICK_AT[stop.id];

		return [stop.id, pin([x, y, z + 16])];
	}),
);

function Dot({ tool }: { tool: Tool }) {
	return (
		<span
			aria-hidden
			className="size-2 shrink-0 rounded-full"
			style={{ background: TOOL_COLOR[tool] }}
		/>
	);
}

/** A Station's name and what thinks or runs for it, pinned over its machine. Wide figures only. */
function Label({ stop, on }: { stop: Stop; on: boolean }) {
	const main =
		stop.tools.find((t) => t !== "You" && t !== "GitHub Issues") ?? stop.tools[0] ?? "You";

	return (
		<p
			aria-hidden
			className={`-translate-x-1/2 -translate-y-full pointer-events-none absolute hidden items-center gap-1.5 whitespace-nowrap rounded-md border bg-card/90 px-1.5 py-0.5 text-[11px] text-muted-foreground shadow-sm transition-colors duration-200 @3xl:flex ${on ? "border-foreground text-foreground" : ""}`}
			style={LABEL_AT[stop.id]}
		>
			<Dot tool={stop.kind === "gate" ? "You" : stop.brain ? "Claude Code" : main} />
			<span className="font-semibold">{stop.name.replace("Gate: ", "Gate · ")}</span>
			<span>{stop.brain ?? (stop.kind === "gate" ? "you" : main)}</span>
		</p>
	);
}

/** The picked Station, or the one the crate is at, in full: everything the Factory gives it. */
function StationCard({
	stop,
	onSite,
	onResume,
	onStamp,
}: {
	stop: Stop | undefined;
	onSite: string;
	onResume: (() => void) | null;
	onStamp: (() => void) | null;
}) {
	const resume = (
		<p className="flex flex-wrap gap-2">
			{onStamp && (
				<button
					className="rounded-full border-2 border-foreground bg-primary px-3 py-0.5 font-semibold text-primary-foreground text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
					onClick={onStamp}
					type="button"
				>
					Stamp it ✓
				</button>
			)}
			<ResumeButton onResume={onResume} />
		</p>
	);

	if (!stop) {
		return (
			<aside aria-live="polite" className="space-y-2 rounded-2xl border bg-card p-4 text-sm">
				<p className="font-semibold">The shelf: the live site</p>
				<p className="text-muted-foreground">
					{onSite}. Next.js on Vercel, built with Turborepo; Redis counts each visitor's Runs. Each
					morning, Retest runs again the Experiments whose framework versions changed.
				</p>
				{resume}
			</aside>
		);
	}

	const skill = (name: string) =>
		`${siteConfig.links.github}/blob/main/.claude/skills/${name}/SKILL.md`;

	return (
		<aside aria-live="polite" className="space-y-3 rounded-2xl border bg-card p-4 text-sm">
			<header className="space-y-1">
				<p className="flex items-baseline justify-between gap-2">
					<span className="font-semibold">{stop.name}</span>
					<span className="font-mono text-muted-foreground text-xs">{when(stop)}</span>
				</p>
				<p className="text-muted-foreground">{stop.does}</p>
			</header>
			<dl className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-3 gap-y-2 text-xs">
				<dt className="text-muted-foreground">Runs on</dt>
				<dd className="flex flex-wrap gap-x-3 gap-y-1">
					{stop.tools.map((tool) => (
						<span className="flex items-center gap-1.5" key={tool}>
							<Dot tool={tool} />
							{tool}
						</span>
					))}
				</dd>
				<dt className="text-muted-foreground">Brain</dt>
				<dd>{stop.brain ?? (stop.kind === "gate" ? "Yours" : "No AI")}</dd>
				{stop.skills.length > 0 && (
					<>
						<dt className="text-muted-foreground">Skills</dt>
						<dd className="flex flex-wrap gap-1">
							{stop.skills.map((name) => (
								<a
									className="rounded bg-muted px-1 font-mono hover:underline"
									href={skill(name)}
									key={name}
								>
									{name}
								</a>
							))}
						</dd>
					</>
				)}
				{stop.rules.length > 0 && (
					<>
						<dt className="text-muted-foreground">Reads</dt>
						<dd>{stop.rules.join(", ")}</dd>
					</>
				)}
				<dt className="text-muted-foreground">May</dt>
				<dd>{stop.may}</dd>
			</dl>
			{resume}
		</aside>
	);
}

type Pick = StopId | PropId | "clock";

// Where each object's label sits: above it, or below the cabinet, clear of the Station labels.
const TAG_AT: Record<PropId | "clock", k.Point3> = {
	skills: [-40, -108, 46],
	rules: [32, -108, 64],
	context: [-160, -86, 0],
	clock: [CLOCK.x, -108, CLOCK.z + CLOCK.r + 3],
};

/** An invisible, focusable target over a machine or an object: hover previews it, click or Enter pins it. */
function Picker({
	id,
	label,
	point,
	hold,
	hover,
}: {
	id: Pick;
	label: string;
	point: k.Point3;
	hold: (id: Pick) => void;
	hover: (id: Pick | null) => void;
}) {
	const [x, y] = at(...point);

	return (
		<circle
			aria-label={label}
			className="fx-pick"
			cx={x}
			cy={y}
			onClick={() => hold(id)}
			onKeyDown={(event) => {
				if (event.key === "Enter" || event.key === " ") {
					event.preventDefault();
					hold(id);
				}
			}}
			onPointerEnter={() => hover(id)}
			onPointerLeave={() => hover(null)}
			r="14"
			role="button"
			tabIndex={0}
		/>
	);
}

/** A small label pinned over an object of the library. Wide figures only, like the Station labels. */
function Tag({
	at: point,
	on,
	below = false,
	children,
}: {
	at: k.Point3;
	on: boolean;
	below?: boolean;
	children: ReactNode;
}) {
	return (
		<p
			aria-hidden
			className={`-translate-x-1/2 pointer-events-none absolute hidden items-center gap-1.5 whitespace-nowrap rounded-md border bg-card/90 px-1.5 py-0.5 text-[11px] text-muted-foreground shadow-sm transition-colors duration-200 @3xl:flex ${below ? "translate-y-1" : "-translate-y-full"} ${on ? "border-foreground text-foreground" : ""}`}
			style={pin(point)}
		>
			<span aria-hidden className="size-2 shrink-0 rounded-full bg-muted-foreground" />
			{children}
		</p>
	);
}

/** Retest's carriage: it moves over each crate on the shelf, lifts it, re-tests it and puts it back. */
function useRetest(crates: number, reduced: boolean) {
	const [state, setState] = useState({ slot: 0, lifted: false });

	useEffect(() => {
		if (reduced || crates === 0) {
			return;
		}

		const tick = setTimeout(
			() =>
				setState(({ slot, lifted }) =>
					lifted ? { slot: (slot + 1) % crates, lifted: false } : { slot, lifted: true },
				),
			state.lifted ? 1600 : MOVE + 500,
		);

		return () => clearTimeout(tick);
	}, [state, crates, reduced]);

	return state;
}

/** The time, read only in the browser (the page is built once), then every minute. */
function useNow() {
	const [now, setNow] = useState<Date | null>(null);

	useEffect(() => {
		setNow(new Date());
		const minute = setInterval(() => setNow(new Date()), 60_000);

		return () => clearInterval(minute);
	}, []);

	return now;
}

const utc = (date: Date) => date.toISOString().slice(11, 16) + " UTC";
const SCHEDULED = STOPS.filter((stop) => stop.cron).sort((a, b) => when(a).localeCompare(when(b)));
// A day is one turn of the dial, midnight UTC at the top.
const dayTurn = (hour: number, minute: number) => ((hour + minute / 60) / 24) * 360;

/** The day clock's face, drawn in the wall's plane: one turn per day, a dot at each Station's time. */
function Clock({ now }: { now: Date | null }) {
	const r = CLOCK.r;
	const ticks = Array.from({ length: 24 }, (_, hour) => {
		const a = (dayTurn(hour, 0) * Math.PI) / 180;
		const inner = hour % 6 === 0 ? r - 1.6 : r - 0.9;

		return `M${(Math.sin(a) * inner).toFixed(2)} ${(-Math.cos(a) * inner).toFixed(2)}L${(Math.sin(a) * (r - 0.3)).toFixed(2)} ${(-Math.cos(a) * (r - 0.3)).toFixed(2)}`;
	}).join("");
	const line = { vectorEffect: "non-scaling-stroke" } as const;

	return (
		<g transform={CLOCK_AT}>
			<circle
				fill="var(--anatomy-card)"
				r={r}
				stroke="var(--anatomy-mid)"
				strokeWidth="0.8"
				style={line}
			/>
			<path d={ticks} stroke="var(--anatomy-lo)" strokeWidth="0.6" style={line} />
			{SCHEDULED.map((stop) => {
				const [minute = "0", hour = "0"] = (stop.cron ?? "").split(" ");
				const a = (dayTurn(Number(hour), Number(minute)) * Math.PI) / 180;

				return (
					<circle
						cx={Math.sin(a) * (r - 2.8)}
						cy={-Math.cos(a) * (r - 2.8)}
						fill="var(--fx-source)"
						key={stop.id}
						r="0.7"
					/>
				);
			})}
			{now && (
				<path
					d={`M0 0L${(Math.sin((dayTurn(now.getUTCHours(), now.getUTCMinutes()) * Math.PI) / 180) * (r - 1.8)).toFixed(2)} ${(-Math.cos((dayTurn(now.getUTCHours(), now.getUTCMinutes()) * Math.PI) / 180) * (r - 1.8)).toFixed(2)}`}
					stroke="var(--anatomy-lit)"
					strokeLinecap="round"
					strokeWidth="1"
					style={line}
				/>
			)}
			<circle fill="var(--anatomy-mid)" r="0.6" />
			<text fill="var(--anatomy-muted)" fontSize="1.8" textAnchor="middle" y="4.2">
				UTC
			</text>
		</g>
	);
}

function ResumeButton({ onResume }: { onResume: (() => void) | null }) {
	return onResume ? (
		<button
			className="rounded-full border px-2.5 py-0.5 text-xs outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
			onClick={onResume}
			type="button"
		>
			Resume the tour
		</button>
	) : null;
}

/** An object of the library in full: every skill, rule or decision it holds, linked. */
function PropCard({ prop, onResume }: { prop: Prop; onResume: (() => void) | null }) {
	return (
		<aside aria-live="polite" className="space-y-3 rounded-2xl border bg-card p-4 text-sm">
			<header className="space-y-1">
				<p className="flex items-baseline justify-between gap-2">
					<span className="font-semibold">{prop.name}</span>
					<span className="font-mono text-muted-foreground text-xs">
						{prop.items.length} in the repo
					</span>
				</p>
				<p className="text-muted-foreground">{prop.does}</p>
			</header>
			<ul className="max-h-72 space-y-1.5 overflow-y-auto text-xs">
				{prop.items.map((item) => (
					<li key={item.label}>
						<a className="font-medium hover:underline" href={item.href}>
							{item.label}
						</a>
						{item.detail && <span className="text-muted-foreground"> · {item.detail}</span>}
					</li>
				))}
			</ul>
			<ResumeButton onResume={onResume} />
		</aside>
	);
}

/** The day clock in full: every scheduled Station in the order the day runs them. */
function ClockCard({ now, onResume }: { now: Date | null; onResume: (() => void) | null }) {
	return (
		<aside aria-live="polite" className="space-y-3 rounded-2xl border bg-card p-4 text-sm">
			<header className="space-y-1">
				<p className="flex items-baseline justify-between gap-2">
					<span className="font-semibold">The day clock</span>
					<span className="font-mono text-muted-foreground text-xs">
						{now ? `now ${utc(now)}` : "UTC"}
					</span>
				</p>
				<p className="text-muted-foreground">
					One turn a day. The jobs run early, so a draft is waiting when you start your day.
				</p>
			</header>
			<ul className="space-y-1 font-mono text-xs">
				{SCHEDULED.map((stop) => (
					<li className="flex justify-between gap-3" key={stop.id}>
						<span>{stop.name}</span>
						<span className="text-muted-foreground">{when(stop)}</span>
					</li>
				))}
			</ul>
			<ResumeButton onResume={onResume} />
		</aside>
	);
}
