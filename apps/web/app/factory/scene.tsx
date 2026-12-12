"use client";

import * as k from "@workspace/iso-kit";
import {
	type CSSProperties,
	type ReactNode,
	useEffect,
	useMemo,
	useRef,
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
	CLOCK,
	CLOCK_AT,
	CRATE_AT,
	DRAFT_WRIST,
	H,
	LAMP,
	LAMPS,
	LEARN,
	LOOK_AT,
	LOOP,
	nextSlot,
	P,
	PICK_AT,
	PROP_AT,
	SHELF_SLOTS,
	SHELF_Y,
	TRIAGE_STAMP,
	W,
} from "./geometry";

// The tour: one crate down the line and into main, the shelf; then Vercel's truck takes a copy of main to
// the site. Overnight the day clock turns to 05:00, Retest's cron fires, and Retest takes the crate round its
// belt back to CI: merged with no stamp, into main and deployed again. Report runs beside it.
// The crate stands still in main while Vercel deploys and while the night passes.
type Place = keyof typeof CRATE_AT | "deploy" | "wake";
// hour: the day clock's time at this step, counted on from the first morning (29 is 05:00 the next day).
type Step = { at: Place; dwell: number; hour: number; move?: number; retest?: true };
const TOUR: Step[] = [
	{ at: "intake", dwell: 1600, hour: 6 },
	{ at: "triage", dwell: 1800, hour: 6.5 },
	{ at: "confirm", dwell: 2600, hour: 6.75 },
	{ at: "draft", dwell: 2400, hour: 7 },
	{ at: "ci", dwell: 2200, hour: 7.25 },
	{ at: "merge", dwell: 2600, hour: 7.5 },
	{ at: "ship", dwell: 400, hour: 7.6 },
	{ at: "corner", dwell: 0, move: 400, hour: 7.62 },
	{ at: "turn", dwell: 0, move: 800, hour: 7.65 },
	{ at: "stock", dwell: 1800, move: 0, hour: 7.7 },
	{ at: "deploy", dwell: 2600, move: 0, hour: 7.8 },
	{ at: "wake", dwell: 3200, move: 0, hour: 29, retest: true },
	{ at: "chute", dwell: 0, move: 500, hour: 29.05, retest: true },
	{ at: "return", dwell: 2200, move: 600, hour: 29.1, retest: true },
	{ at: "bend", dwell: 0, move: 400, hour: 29.12, retest: true },
	{ at: "ci", dwell: 1800, hour: 29.25, retest: true },
	{ at: "merge", dwell: 1800, hour: 29.4, retest: true },
	{ at: "ship", dwell: 400, hour: 29.45, retest: true },
	{ at: "corner", dwell: 0, move: 400, hour: 29.47, retest: true },
	{ at: "turn", dwell: 0, move: 800, hour: 29.5, retest: true },
	{ at: "stock", dwell: 1600, move: 0, hour: 29.55, retest: true },
	{ at: "deploy", dwell: 2600, move: 0, hour: 29.6, retest: true },
];
const STOP_OF: Record<Place, StopId | null> = {
	intake: "intake",
	triage: "triage",
	confirm: "confirm",
	draft: "draft",
	ci: "ci",
	merge: "merge",
	ship: "ship",
	retest: "retest",
	report: "report",
	corner: "ship",
	turn: "ship",
	load: "ship",
	dock: "ship",
	stock: null,
	deploy: "ship",
	wake: "retest",
	chute: "retest",
	return: "retest",
	bend: "retest",
};
const stopOf = (step: Step) =>
	step.at === "stock" ? null : step.retest ? "retest" : STOP_OF[step.at];
const step = (at: Place, retest = false) =>
	TOUR.findIndex((s) => s.at === at && Boolean(s.retest) === retest);
const at3 = (place: Place) =>
	(place === "deploy" || place === "wake" ? CRATE_AT.stock : CRATE_AT[place]) ?? [0, 0, 0];
const START = at3("intake");
const MOVE = 900; // ms from one Stop to the next
const RUNS = new Set<Place>(["turn", "chute", "return", "bend"]); // stretches of plain belt
const IN_MAIN = new Set<Place>(["stock", "deploy", "wake"]);
const VIEW = { x: 0, y: 0, w: W, h: H };

// The camera: room scale on the line, the whole floor in the overview. It scales and moves the figure,
// labels included, inside a frame that clips it; the labels scale back so their words keep their size.
// ponytail: phones keep the figure's wide shape and frame about one room; a taller phone frame if it's too flat.
const ZOOM = { wide: 1.9, narrow: 4 };
const camera = (look: k.Point3 | null, zoom: number): CSSProperties => {
	if (!look) {
		return { "--zoom": 1, "--cam-x": "0%", "--cam-y": "0%" } as CSSProperties;
	}

	const [cx, cy] = at(...look);
	const [w, h] = [W / zoom, H / zoom];
	const x0 = Math.min(Math.max(cx - w / 2, 0), W - w);
	const y0 = Math.min(Math.max(cy - h / 2, 0), H - h);

	return {
		"--zoom": zoom,
		"--cam-x": `${(-(x0 / W) * 100).toFixed(3)}%`,
		"--cam-y": `${(-(y0 / H) * 100).toFixed(3)}%`,
	} as CSSProperties;
};

const lookOf = (id: Pick): k.Point3 =>
	id in LOOK_AT
		? LOOK_AT[id as keyof typeof LOOK_AT]
		: id === "clock"
			? PROP_AT.clock
			: LOOK_AT.library;
const PICKS = new Set<string>([
	...STOPS.map((s) => s.id),
	"skills",
	"rules",
	"context",
	"clock",
	"main",
]);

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

const NARROW = "(max-width: 639px)";
const useNarrow = () =>
	useSyncExternalStore(
		(change) => {
			const query = matchMedia(NARROW);
			query.addEventListener("change", change);

			return () => query.removeEventListener("change", change);
		},
		() => matchMedia(NARROW).matches,
		() => false,
	);
// False on the server and in the first render, so the static page shows the whole floor.
const useMounted = () =>
	useSyncExternalStore(
		() => () => {},
		() => true,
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

// What rides the line: a teal Source, then a purple pull request; olive is what the agents read and learn.
// Who runs each machine: blue GitHub Actions, orange Claude, yellow you. Shared with the legend.
const TINT_CSS = `
@property --zoom{syntax:"<number>";inherits:true;initial-value:1}
@property --cam-x{syntax:"<percentage>";inherits:false;initial-value:0%}
@property --cam-y{syntax:"<percentage>";inherits:false;initial-value:0%}
.fx-camera{transform:scale(var(--zoom)) translate(var(--cam-x),var(--cam-y));transform-origin:0 0}
.fx-glide{transition:--zoom 1100ms cubic-bezier(0.65,0,0.35,1),--cam-x 1100ms cubic-bezier(0.65,0,0.35,1),--cam-y 1100ms cubic-bezier(0.65,0,0.35,1)}
.fx-pin{scale:calc(1 / var(--zoom));transform-origin:50% 100%}
:root{--fx-room-01:#9a6b12;--fx-room-02:#b0405c;--fx-room-03:#6b55a0;--fx-room-04:#3b64a0;--fx-room-05:#4a7a4a;--fx-room-06:#2d7a7a;--fx-room-07:#a2502f}
.dark{--fx-room-01:#e0b060;--fx-room-02:#e88098;--fx-room-03:#ad9ae0;--fx-room-04:#86a8e0;--fx-room-05:#96c896;--fx-room-06:#78c8c8;--fx-room-07:#e09478}
${[1, 2, 3, 4, 5, 6, 7].map((n) => `.fx-room-0${n}{--room:var(--fx-room-0${n})}`).join("")}
.fx-floor{--anatomy-top:color-mix(in oklab,var(--room) 22%,var(--anatomy-card));--anatomy-paper:color-mix(in oklab,var(--room) 16%,var(--anatomy-card));
  --anatomy-shade-0:color-mix(in oklab,var(--room) 22%,var(--anatomy-card));--anatomy-shade-1:color-mix(in oklab,var(--room) 20%,var(--anatomy-card));
  --anatomy-shade-2:color-mix(in oklab,var(--room) 18%,var(--anatomy-card));--anatomy-shade-3:color-mix(in oklab,var(--room) 16%,var(--anatomy-card));
  --anatomy-mid:color-mix(in oklab,var(--room) 75%,var(--anatomy-card));--anatomy-lo:color-mix(in oklab,var(--room) 45%,var(--anatomy-card))}
.fx-red{--tint:#e5484d;--tint-line:#e5484d}
.fx-amber{--tint:#f5a524;--tint-line:#f5a524}
.fx-green{--tint:#30a46c;--tint-line:#30a46c}
.iso{--fx-source:#00696c;--fx-learn:#7a785f;--fx-draft:#8250df;--fx-gh:#0969da;--fx-claude:#c15f3c;--fx-you:var(--primary);--fx-you-line:color-mix(in oklab,var(--primary) 55%,#000)}
.dark .iso{--fx-source:#7dd5d7;--fx-learn:#cbc998;--fx-draft:#a371f7;--fx-gh:#4493f8;--fx-claude:#d97757;--fx-you-line:var(--primary)}
.fx-source{--tint:var(--fx-source);--tint-line:var(--fx-source)}
.fx-draft{--tint:var(--fx-draft);--tint-line:var(--fx-draft)}
.fx-gh{--tint:var(--fx-gh);--tint-line:var(--fx-gh)}
.fx-claude{--tint:var(--fx-claude);--tint-line:var(--fx-claude)}
.fx-lib{--tint:var(--fx-learn);--tint-line:var(--fx-learn)}
.fx-you{--tint:var(--fx-you);--tint-line:var(--fx-you-line)}
.fx-vercel{--tint:var(--foreground);--tint-line:var(--foreground)}
.fx-source,.fx-draft,.fx-gh,.fx-claude,.fx-lib,.fx-you,.fx-vercel,.fx-red,.fx-amber,.fx-green{
  --anatomy-paper:color-mix(in oklab,var(--tint) 14%,var(--anatomy-card));--anatomy-face:var(--anatomy-paper);
  --anatomy-top:color-mix(in oklab,var(--tint) 30%,var(--anatomy-card));--anatomy-lit-top:var(--anatomy-top);
  --anatomy-shade-0:color-mix(in oklab,var(--tint) 46%,var(--anatomy-card));--anatomy-shade-1:color-mix(in oklab,var(--tint) 40%,var(--anatomy-card));
  --anatomy-shade-2:color-mix(in oklab,var(--tint) 34%,var(--anatomy-card));--anatomy-shade-3:color-mix(in oklab,var(--tint) 28%,var(--anatomy-card));
  --anatomy-lit-shade:var(--anatomy-shade-1);
  --anatomy-hi:var(--tint-line);--anatomy-mid:var(--tint-line);--anatomy-lo:color-mix(in oklab,var(--tint-line) 60%,var(--anatomy-card));--anatomy-lit:var(--tint-line)}
.fx-learn{fill:none;stroke:var(--fx-learn);stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke;stroke-dasharray:3 9}
.fx-learn{animation:fx-flow 1.6s linear infinite}
.fx-loop{fill:none;stroke:var(--fx-gh);stroke-width:1.6;stroke-linecap:round;vector-effect:non-scaling-stroke;stroke-dasharray:2 10;animation:fx-flow 1.2s linear infinite}
.fx-load{animation:fx-load 1600ms linear both}
@keyframes fx-load{0%{opacity:0}12%{opacity:1}85%{opacity:1}to{opacity:0}}
@keyframes fx-flow{from{stroke-dashoffset:48}to{stroke-dashoffset:0}}
.fx-drop{animation:fx-drop 520ms cubic-bezier(0.5,0,0.9,0.6) both}
@keyframes fx-drop{from{transform:${rise(16)};opacity:0}30%{opacity:1}to{transform:none}}
.fx-press{animation:fx-press 520ms ease-in-out ${MOVE}ms 2}
@keyframes fx-press{40%{transform:${rise(-3.6)}}}
.fx-work{animation:fx-work 700ms ease-in-out ${MOVE}ms 3}
@keyframes fx-work{50%{transform:${rise(-4)}}}
[data-room]>:is(.fx-red,.fx-amber,.fx-green){opacity:.3}
${["intake", "triage", "draft", "ci", "ship", "retest"].map((id) => `[data-busy="${id}"] [data-room="${id}"]>.fx-green`).join(",")}{opacity:1;filter:drop-shadow(0 0 2px #30a46c)}
@media (prefers-reduced-motion:no-preference){${["intake", "triage", "draft", "ci", "ship", "retest"].map((id) => `[data-busy="${id}"] [data-room="${id}"]>.fx-green`).join(",")}{animation:fx-pulse 1.2s ease-in-out infinite alternate}[data-busy="retest"] .fx-rerun{animation:fx-blink 500ms steps(2,jump-none) infinite}}
@keyframes fx-pulse{to{opacity:.55}}
@keyframes fx-blink{to{opacity:.2}}
.fx-pick{fill:transparent;cursor:pointer;outline:none}
.fx-pick:focus-visible{stroke:var(--ring);stroke-width:1.5;vector-effect:non-scaling-stroke}
@media (prefers-reduced-motion:reduce){.fx-drop,.fx-press,.fx-work,.fx-learn,.fx-loop,.fx-load{animation:none}.fx-glide{transition:none}}`;

/**
 * The Factory as a factory floor. One crate, a Source, rides the line: Intake drops it, Triage tags it,
 * you stamp it at the first Gate, Draft turns it into a pull request, CI tests it, you stamp it again,
 * and Ship sends it down a belt into Vercel's truck. Then Retest takes an Experiment off the shelf, round its belt
 * back to CI, merged with no stamp and shipped again. Lessons from both Gates flow back under the floor.
 */
export function FactoryScene({ experiments, library }: { experiments: number; library: Prop[] }) {
	const books = (id: PropId) => library.find((prop) => prop.id === id)?.items.length ?? 0;
	const ART = useMemo(
		() => art(experiments, books("skills"), books("rules")),
		[experiments, library],
	);
	const reduced = useReducedMotion();
	const narrow = useNarrow();
	const mounted = useMounted();
	const figure = useRef<HTMLElement>(null);
	const [overview, setOverview] = useState(false);
	const [stage, setStage] = useState(0);
	// A click or Enter pins a Station until "Resume the tour"; a hover only previews it.
	const [held, setHeld] = useState<Pick | null>(null);
	const [hover, setHover] = useState<Pick | null>(null);
	const now = useNow();
	const here = TOUR[stage] ?? { at: "intake", dwell: 0, hour: 6 };
	const spot = here.at;
	const atGate = !here.retest && (spot === "confirm" || spot === "merge");
	const move = here.move ?? MOVE;

	// The tour moves the crate on by itself between Stations. At a Gate it waits for a stamp.
	useEffect(() => {
		if (held || hover || reduced || atGate) {
			return;
		}

		const next = setTimeout(() => setStage((s) => (s + 1) % TOUR.length), here.dwell + move);

		return () => clearTimeout(next);
	}, [here, move, held, hover, reduced, atGate]);

	const hold = (id: Pick) => {
		setHeld(id);
		setOverview(false);
		history.replaceState(null, "", `#${id}`);
		const i = TOUR.findIndex((s) => stopOf(s) === id);

		if (i >= 0) {
			setStage(i);
		}
	};

	const resume = () => {
		setHeld(null);
		history.replaceState(null, "", location.pathname + location.search);
	};

	// A link to a room, /factory#ci, or one from the list below the figure, takes the camera there.
	// biome-ignore lint/correctness/useExhaustiveDependencies: hold only calls state setters
	useEffect(() => {
		const go = () => {
			const id = decodeURIComponent(location.hash.slice(1));

			if (PICKS.has(id)) {
				hold(id as Pick);
				figure.current?.scrollIntoView({
					block: "nearest",
					behavior: matchMedia(REDUCED).matches ? "auto" : "smooth",
				});
			}
		};

		// The same link clicked twice fires no hashchange, so catch that click too.
		const again = (e: MouseEvent) => {
			const a = (e.target as Element | null)?.closest?.("a[href^='#']");

			if (a && a.getAttribute("href") === location.hash) {
				go();
			}
		};

		go();
		addEventListener("hashchange", go);
		addEventListener("click", again);

		return () => {
			removeEventListener("hashchange", go);
			removeEventListener("click", again);
		};
	}, []);

	const stamp = () => {
		resume();
		setStage((s) => s + 1);
	};

	const still = (style: CSSProperties): CSSProperties =>
		reduced ? { ...style, transition: "none" } : style;

	const shown = hover ?? held ?? stopOf(here);
	const s = STOPS.find((stop) => stop.id === shown);
	const prop = library.find((item) => item.id === shown);
	const onSite = `${experiments} Experiment${experiments === 1 ? "" : "s"} on the site`;
	const readout = s
		? `${s.name} · ${when(s)}`
		: prop
			? `${prop.name} · ${prop.items.length} in the repo`
			: shown === "clock"
				? `The day clock · ${now ? utc(now) : "UTC"}`
				: `main · ${onSite}`;
	const between = (from: number, to: number) => stage > from && stage <= to;
	const autoMerge = Boolean(here.retest) && spot === "merge";
	const shipping = spot === "ship" || spot === "turn" || spot === "deploy";
	const lit = spot === "ci" || spot === "merge" || shipping;
	// Where it lands in main: the shelf's next free slot on the top deck.
	const slot = nextSlot(experiments);
	const dropping = stage === 0 || spot === "stock";
	const crateAt: k.Point3 = IN_MAIN.has(spot) ? [slot, SHELF_Y, START[2]] : at3(spot);
	// The camera follows the crate, or goes to the room picked; the overview shows the whole floor.
	// Wide, it pans along the row the crate is in, the line or the rooms across the aisle; narrow, it frames the crate.
	const look =
		!mounted || overview
			? null
			: held
				? lookOf(held)
				: narrow
					? crateAt
					: ([crateAt[0], crateAt[1] > 0 ? 20 : -46, 8] as k.Point3);

	return (
		<figure className="iso flex w-full scroll-mt-4 flex-col items-center gap-6" ref={figure}>
			<style href="factory-iso" precedence="default">
				{k.ISO_CSS + TINT_CSS}
			</style>
			<div className="iso-plate w-full">
				<div aria-hidden="true" className="iso-plate-corners">
					<span className="iso-plate-corner" data-corner="fig">
						Fig 1
					</span>
					<span className="iso-plate-corner" data-corner="title">
						One Source, round the loop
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
						<div className="relative overflow-hidden">
							<div
								className={`fx-camera relative ${mounted ? "fx-glide" : ""}`}
								style={camera(look, narrow ? ZOOM.narrow : ZOOM.wide)}
							>
								<svg
									aria-label="A factory floor in two rows of rooms. Along one straight belt, the line: Intake, Triage, a Gate where you stamp the crate, Draft, CI, a second Gate and Ship, which turns down into main, the stockroom of live Experiments, and on to Vercel's truck. Across the aisle, the library the agents read, Report, and Retest, whose belt brings Experiments from main back to CI."
									className="iso-svg"
									data-busy={STOP_OF[spot] ?? undefined}
									role="img"
									viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
								>
									<g dangerouslySetInnerHTML={html(ART.under)} />
									<path className="fx-learn" d={LEARN.toTriage} />
									<path className="fx-learn" d={LEARN.toDraft} />
									<g dangerouslySetInnerHTML={html(ART.back)} />
									<path className="fx-loop" d={LOOP} />
									<Clock hour={here.hour} jump={stage === 0 || reduced} />
									{ART.top.map(({ x, svg }) => (
										<g dangerouslySetInnerHTML={html(svg)} key={x} />
									))}
									<g
										className={`fx-claude ${spot === "triage" ? "fx-press" : ""}`}
										dangerouslySetInnerHTML={html(TRIAGE_STAMP)}
										key={`stamp-${spot === "triage"}`}
									/>
									<g
										className={`fx-claude ${spot === "draft" ? "fx-work" : ""}`}
										dangerouslySetInnerHTML={html(DRAFT_WRIST)}
										key={`wrist-${spot === "draft"}`}
									/>
									<g
										style={{
											transform: along(crateAt),
											// On a belt run it rolls at a steady speed; between Stations it eases.
											transition:
												move === 0 || stage === 0 || reduced
													? "none"
													: `transform ${move}ms ${RUNS.has(spot) ? "linear" : ease}`,
										}}
									>
										{/* Intake drops each new Source onto the belt; at Draft it turns into a pull request; merged, it drops into main. */}
										<g className={dropping ? "fx-drop" : undefined} key={`drop-${dropping}`}>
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
									{/* Vercel deploys main: a copy rides Ship's belt into the truck. */}
									<g
										style={{
											transform: along(at3(spot === "deploy" ? "dock" : "load")),
											transition:
												spot === "deploy" && !reduced ? "transform 1400ms linear" : "none",
										}}
									>
										<g
											className={spot === "deploy" ? "fx-load fx-vercel" : "fx-vercel"}
											dangerouslySetInnerHTML={html(ART.crate.draft)}
											key={`copy-${spot === "deploy"}`}
											style={{ opacity: spot === "deploy" ? undefined : 0 }}
										/>
									</g>
									<g dangerouslySetInnerHTML={html(ART.front)} />
									<g dangerouslySetInnerHTML={html(shipping ? LAMP.ship.on : LAMP.ship.off)} />
									{LAMPS.map(([x, y], i) => (
										<circle
											cx={x}
											cy={y}
											fill={lit ? "var(--fx-source)" : "var(--anatomy-lo)"}
											key={x}
											r="0.9"
											style={still({
												transition: `fill 200ms ease ${spot === "ci" ? move + i * 300 : 0}ms`,
											})}
										/>
									))}
									<Gate
										arms={ARMS.confirm}
										open={between(step("confirm"), step("deploy"))}
										still={still}
										you={ART.you.confirm}
									/>
									<Gate
										arms={ARMS.merge}
										delay={autoMerge ? move : 0}
										open={
											between(step("merge"), step("deploy")) ||
											between(step("merge", true) - 1, TOUR.length)
										}
										still={still}
										you={ART.you.merge}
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
									(stop.id === spot && (atGate || autoMerge)) ||
									(stop.id === "ship" && spot === "deploy") ||
									(stop.id === "retest" && (spot === "wake" || spot === "return")) ? null : (
										<Label key={stop.id} on={stop.id === shown} stop={stop} />
									),
								)}
								{/* The library's labels show only while one is picked: the wall already names them. */}
								{library.map((item) =>
									item.id === shown ? (
										<Tag at={TAG_AT[item.id]} below={item.id === "context"} key={item.id}>
											<span className="font-semibold">{item.name}</span>
											<span>{item.items.length}</span>
										</Tag>
									) : null,
								)}
								{shown === "clock" && (
									<Tag at={TAG_AT.clock}>
										<span className="font-semibold">Clock</span>
										<span>{now ? utc(now) : "UTC"}</span>
									</Tag>
								)}
								{spot === "stock" && (
									<Chip style={pin([slot, SHELF_Y, 26])}>merged into main ✓</Chip>
								)}
								{spot === "deploy" && (
									<Chip style={LABEL_AT.ship}>Vercel deploys main to the site…</Chip>
								)}
								{/* Retest doesn't follow a merge: it waits for its cron, every morning at 05:00 UTC. */}
								{spot === "wake" && (
									<Chip style={LABEL_AT.retest}>
										05:00 UTC, next morning: the cron starts Retest ⏰
									</Chip>
								)}
								{spot === "return" && (
									<Chip style={LABEL_AT.retest}>new framework versions: back to CI</Chip>
								)}
								{autoMerge && (
									<p
										className="fx-pin -translate-x-1/2 -translate-y-full pointer-events-none absolute whitespace-nowrap rounded-md border border-[#2ead33] bg-card px-1.5 text-[11px] text-foreground shadow-sm"
										style={{ ...LABEL_AT.merge, ...still(fade(true, move)) }}
									>
										green, merges itself ✓
									</p>
								)}
								{/* At a Gate the crate waits for a stamp: here, the visitor is the maintainer. */}
								{atGate && (
									<div
										className="fx-pin -translate-x-1/2 -translate-y-full absolute"
										style={LABEL_AT[spot]}
									>
										<button
											className="rounded-full border-2 border-foreground bg-primary px-3 py-1 font-semibold text-primary-foreground text-xs shadow-md outline-none transition-transform duration-150 ease-out hover:scale-105 focus-visible:ring-2 focus-visible:ring-ring active:scale-95 motion-reduce:transition-none"
											onClick={stamp}
											type="button"
										>
											Stamp it ✓
										</button>
									</div>
								)}
								{experiments > SHELF_SLOTS && (
									<p
										className="fx-pin -translate-x-1/2 pointer-events-none absolute rounded-md border bg-card px-1.5 text-[11px] text-muted-foreground"
										style={pin([430, 68, 0])}
									>
										+{experiments - SHELF_SLOTS} more
									</p>
								)}
							</div>
							<button
								className="absolute top-2 right-2 rounded-full border bg-card/90 px-2.5 py-0.5 text-xs shadow-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
								onClick={() => {
									if (overview) {
										resume();
									}

									setOverview(!overview);
								}}
								type="button"
							>
								{overview ? "Follow the crate" : "Overview"}
							</button>
						</div>
						{prop ? (
							<PropCard onResume={held ? resume : null} prop={prop} />
						) : shown === "clock" ? (
							<ClockCard now={now} onResume={held ? resume : null} />
						) : (
							<StationCard
								onResume={held ? resume : null}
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
						What the agents read: skills, rules, context, your lessons
					</Key>
				</span>
				<span className="iso-keys">
					<Key color="var(--fx-gh)">Runs on GitHub Actions</Key>
					<Key color="var(--fx-claude)">Thinks with Claude</Key>
					<Key color="var(--fx-you)">You, at the Gates</Key>
					<Key color="var(--foreground)">Ships on Vercel</Key>
				</span>
				<span className="iso-caption">
					Each Station is one job; the crate waits at each Gate until someone stamps it. Here,
					that's you. Retest's belt brings every Experiment back from the shelf to CI, and that time
					it merges itself.
				</span>
			</figcaption>
		</figure>
	);
}

/** A Gate: you beside a barrier across the belt, which lifts once the crate is stamped. */
/** A short note pinned over the scene for one step of the tour. */
function Chip({ style, children }: { style?: CSSProperties; children: ReactNode }) {
	return (
		<p
			className="fx-pin -translate-x-1/2 -translate-y-full pointer-events-none absolute whitespace-nowrap rounded-md border border-foreground bg-card px-1.5 text-[11px] text-foreground shadow-sm"
			style={style}
		>
			{children}
		</p>
	);
}

function Gate({
	arms,
	open,
	you,
	still,
	delay = 0,
}: {
	arms: { open: string; closed: string };
	open: boolean;
	you: string;
	still: (style: CSSProperties) => CSSProperties;
	delay?: number;
}) {
	return (
		<>
			<g style={still(fade(!open))} dangerouslySetInnerHTML={html(arms.closed)} />
			<g style={still(fade(open, delay))} dangerouslySetInnerHTML={html(arms.open)} />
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
	"GitHub Actions": "var(--fx-gh)",
	"GitHub Issues": "var(--fx-draft)",
	"Claude Code": "var(--fx-claude)",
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

/** A Station's name, pinned over its machine, and in its colour what runs it: Claude's model, or the tool. */
function Label({ stop, on }: { stop: Stop; on: boolean }) {
	const main = stop.tools.find((t) => t !== "GitHub Issues") ?? "You";
	const [who, color] = stop.brain
		? [stop.brain.replace("Claude ", ""), "var(--fx-claude)"]
		: main === "You"
			? ["you", "var(--fx-you-line)"]
			: [main, TOOL_COLOR[main]];

	return (
		<p
			aria-hidden
			className={`fx-pin -translate-x-1/2 -translate-y-full pointer-events-none absolute hidden items-center gap-1.5 whitespace-nowrap rounded-md border bg-card/90 px-1.5 py-0.5 text-[11px] text-muted-foreground shadow-sm transition-colors duration-200 @3xl:flex ${on ? "border-foreground text-foreground" : ""}`}
			style={LABEL_AT[stop.id]}
		>
			<span className="font-semibold">{stop.name.replace("Gate: ", "Gate · ")}</span>
			<span style={{ color }}>{who}</span>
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
				<p className="font-semibold">main: the repo's main branch</p>
				<p className="text-muted-foreground">
					{onSite}. Every merge lands in main, and Vercel deploys main to the site: Next.js, built
					with Turborepo; Redis counts each visitor's Runs. Every morning at 05:00 UTC, Retest's
					cron takes back to CI the Experiments whose framework versions changed.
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

type Pick = StopId | PropId | "clock" | "main";

// Where each object's label sits: above it, or below the cabinet, clear of the Station labels.
const TAG_AT: Record<PropId | "clock", k.Point3> = {
	skills: [30, 42, 30],
	rules: [76, 39, 28],
	context: [10, 76, 0],
	clock: [CLOCK.x, -120, CLOCK.z + CLOCK.r + 3],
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
	below = false,
	children,
}: {
	at: k.Point3;
	below?: boolean;
	children: ReactNode;
}) {
	return (
		<p
			aria-hidden
			className={`fx-pin -translate-x-1/2 pointer-events-none absolute hidden items-center gap-1.5 whitespace-nowrap rounded-md border border-foreground bg-card/90 px-1.5 py-0.5 text-[11px] text-foreground shadow-sm @3xl:flex ${below ? "translate-y-1" : "-translate-y-full"}`}
			style={pin(point)}
		>
			<span
				aria-hidden
				className="size-2 shrink-0 rounded-full"
				style={{ background: "var(--fx-learn)" }}
			/>
			{children}
		</p>
	);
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

/** The day clock's face, drawn in the wall's plane: one turn per day, a dot at each Station's time. Its hand
 * follows the tour, so Retest's 05:00 comes round only after the night. */
function Clock({ hour, jump }: { hour: number; jump: boolean }) {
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
			<g
				style={{
					transform: `rotate(${dayTurn(hour, 0)}deg)`,
					transition: jump ? "none" : "transform 1800ms cubic-bezier(0.65, 0, 0.35, 1)",
				}}
			>
				<path
					d={`M0 0L0 ${-(r - 1.8)}`}
					stroke="var(--anatomy-lit)"
					strokeLinecap="round"
					strokeWidth="1"
					style={line}
				/>
			</g>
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
					One turn a day; in the scene its hand follows the tour. The jobs run early, so a draft is
					waiting when you start your day.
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
