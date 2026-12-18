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
import { crateAt, gatesOpen, type Leg, STOP_OF, stopOf, TOUR, waitsForStamp } from "./tour";

const START = crateAt("intake");
const MOVE = 900; // ms from one Stop to the next
const RUNS = new Set<Leg["at"]>(["turn", "chute", "return", "bend"]); // stretches of plain belt
const IN_MAIN = new Set<Leg["at"]>(["stock", "deploy", "wake"]);
const VIEW = { x: 0, y: 0, w: W, h: H };

// The camera: room scale on the line, the whole floor in the overview. It scales and moves the figure,
// labels included, inside a frame that clips it; the labels scale back so their words keep their size.
// ponytail: phones keep the figure's wide shape and frame about one room; a taller phone frame if it's too flat.
const ZOOM = { wide: 1.9, narrow: 4 };
const camera = (look: k.Point3 | null, zoom: number): CSSProperties => {
	// as: CSSProperties has no custom properties; these feed .fx-camera's transform.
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
	} as CSSProperties; // as: custom properties, as above
};

/** Where the camera looks for a pick: its room, the clock, or the library for its objects. */
function lookOf(id: Pick): k.Point3 {
	if (id === "clock") {
		return PROP_AT.clock;
	}

	if (id === "skills" || id === "rules" || id === "context") {
		return LOOK_AT.library;
	}

	return LOOK_AT[id];
}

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

const isPick = (id: string): id is Pick => PICKS.has(id);

// Reduced motion: the tour doesn't play and nothing glides, picking a Station included.
const REDUCED = "(prefers-reduced-motion: reduce)";
const NARROW = "(max-width: 639px)";

/** Whether a media query matches, kept up to date; false on the server. */
const useMedia = (media: string) =>
	useSyncExternalStore(
		(change) => {
			const query = matchMedia(media);
			query.addEventListener("change", change);

			return () => query.removeEventListener("change", change);
		},
		() => matchMedia(media).matches,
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

// The busy room's green stack light: lit and, with motion allowed, pulsing.
const BUSY = ["intake", "triage", "draft", "ci", "ship", "retest"]
	.map((id) => `[data-busy="${id}"] [data-room="${id}"]>.fx-green`)
	.join(",");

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
${BUSY}{opacity:1;filter:drop-shadow(0 0 2px #30a46c)}
@media (prefers-reduced-motion:no-preference){${BUSY}{animation:fx-pulse 1.2s ease-in-out infinite alternate}[data-busy="retest"] .fx-rerun{animation:fx-blink 500ms steps(2,jump-none) infinite}}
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
/** `legend` shows the key under the floor; `overview` starts on the whole floor instead of the crate. */
export function FactoryScene({
	experiments,
	library,
	legend = true,
	overview: startOverview = false,
}: {
	experiments: number;
	library: Prop[];
	legend?: boolean;
	overview?: boolean;
}) {
	// The drawing is ~1 MB of SVG strings: build it once per page, not on every leg of the tour.
	const ART = useMemo(() => {
		const books = (id: PropId) => library.find((prop) => prop.id === id)?.items.length ?? 0;

		return art(experiments, books("skills"), books("rules"));
	}, [experiments, library]);
	const reduced = useMedia(REDUCED);
	const narrow = useMedia(NARROW);
	const mounted = useMounted();
	const figure = useRef<HTMLElement>(null);
	const [overview, setOverview] = useState(startOverview);
	const [leg, setLeg] = useState(0);
	// A click or Enter pins a Station until "Resume the tour"; a hover only previews it.
	const [held, setHeld] = useState<Pick | null>(null);
	const [hover, setHover] = useState<Pick | null>(null);
	const now = useNow();
	const here = TOUR[leg] ?? { at: "intake", dwell: 0, hour: 6 };
	const spot = here.at;
	const atGate = waitsForStamp(here);
	const move = here.move ?? MOVE;

	// The tour moves the crate on by itself between Stations. At a Gate it waits for a stamp.
	useEffect(() => {
		if (held || hover || reduced || atGate) {
			return;
		}

		const next = setTimeout(() => setLeg((l) => (l + 1) % TOUR.length), here.dwell + move);

		return () => clearTimeout(next);
	}, [here, move, held, hover, reduced, atGate]);

	const hold = (id: Pick) => {
		setHeld(id);
		setOverview(false);
		history.replaceState(null, "", `#${id}`);
		const i = TOUR.findIndex((s) => stopOf(s) === id);

		if (i >= 0) {
			setLeg(i);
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
			// ponytail: no decodeURIComponent, room ids are plain ASCII and a bad escape would throw.
			const id = location.hash.slice(1);

			if (isPick(id)) {
				hold(id);
				figure.current?.scrollIntoView({
					block: "nearest",
					behavior: matchMedia(REDUCED).matches ? "auto" : "smooth",
				});
			}
		};

		// The same link clicked twice fires no hashchange, so catch that click too.
		const again = (e: MouseEvent) => {
			// as: a click's target is an Element or null; closest is optional for text nodes.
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
		setLeg((l) => l + 1);
	};

	const still = (style: CSSProperties): CSSProperties =>
		reduced ? { ...style, transition: "none" } : style;

	const shown = hover ?? held ?? stopOf(here);
	const s = STOPS.find((stop) => stop.id === shown);
	const prop = library.find((item) => item.id === shown);
	const onSite = `${experiments} Experiment${experiments === 1 ? "" : "s"} on the site`;
	const readout = readoutOf(shown, { s, prop, now, onSite });
	const gates = gatesOpen(leg);
	const autoMerge = Boolean(here.retest) && spot === "merge";
	const shipping = spot === "ship" || spot === "turn" || spot === "deploy";
	const lit = spot === "ci" || spot === "merge" || shipping;
	// Where it lands in main: the shelf's next free slot on the top deck.
	const slot = nextSlot(experiments);
	const dropping = leg === 0 || spot === "stock";
	const crate: k.Point3 = IN_MAIN.has(spot) ? [slot, SHELF_Y, START[2]] : crateAt(spot);
	const look = mounted && !overview ? lookFor({ held, narrow, crate }) : null;
	const onResume = held ? resume : null;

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
									role="group"
									viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
								>
									<g dangerouslySetInnerHTML={html(ART.under)} />
									<path className="fx-learn" d={LEARN.toTriage} />
									<path className="fx-learn" d={LEARN.toDraft} />
									<g dangerouslySetInnerHTML={html(ART.back)} />
									<path className="fx-loop" d={LOOP} />
									<Clock hour={here.hour} jump={leg === 0 || reduced} />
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
									<Crates
										art={ART.crate}
										at={crate}
										dropping={dropping}
										leg={leg}
										move={move}
										reduced={reduced}
										spot={spot}
										still={still}
									/>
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
										open={gates.confirm}
										still={still}
										you={ART.you.confirm}
									/>
									<Gate
										arms={ARMS.merge}
										delay={autoMerge ? move : 0}
										open={gates.merge}
										still={still}
										you={ART.you.merge}
									/>
									<Pickers hold={hold} hover={setHover} library={library} />
								</svg>
								<Labels
									atGate={atGate}
									autoMerge={autoMerge}
									library={library}
									now={now}
									shown={shown}
									spot={spot}
								/>
								<TourNotes
									autoMerge={autoMerge}
									move={move}
									slot={slot}
									spot={spot}
									still={still}
								/>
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
						{prop && <PropCard onResume={onResume} prop={prop} />}
						{!prop && shown === "clock" && <ClockCard now={now} onResume={onResume} />}
						{!prop && shown !== "clock" && (
							<StationCard
								onResume={onResume}
								onSite={onSite}
								onStamp={atGate && s?.id === spot ? stamp : null}
								stop={s}
							/>
						)}
					</div>
				</div>
			</div>
			{legend && <Legend />}
		</figure>
	);
}

type Still = (style: CSSProperties) => CSSProperties;

/** The crate on the line, and the copy Vercel's truck takes while main deploys. */
function Crates({
	art,
	at: crate,
	dropping,
	leg,
	move,
	reduced,
	spot,
	still,
}: {
	art: { source: string; draft: string };
	at: k.Point3;
	dropping: boolean;
	leg: number;
	move: number;
	reduced: boolean;
	spot: Leg["at"];
	still: Still;
}) {
	return (
		<>
			<g
				style={{
					transform: along(crate),
					// On a belt run it rolls at a steady speed; between Stations it eases.
					transition:
						move === 0 || leg === 0 || reduced
							? "none"
							: `transform ${move}ms ${RUNS.has(spot) ? "linear" : ease}`,
				}}
			>
				{/* Intake drops each new Source onto the belt; at Draft it turns into a pull request; merged, it drops into main. */}
				<g className={dropping ? "fx-drop" : undefined} key={`drop-${dropping}`}>
					<g
						className="fx-source"
						style={still(swap(leg < 3, leg === 3))}
						dangerouslySetInnerHTML={html(art.source)}
					/>
					<g
						className="fx-draft"
						style={still(swap(leg >= 3, leg === 3))}
						dangerouslySetInnerHTML={html(art.draft)}
					/>
				</g>
			</g>
			{/* Vercel deploys main: a copy rides Ship's belt into the truck. */}
			<g
				style={{
					transform: along(crateAt(spot === "deploy" ? "dock" : "load")),
					transition: spot === "deploy" && !reduced ? "transform 1400ms linear" : "none",
				}}
			>
				<g
					className={spot === "deploy" ? "fx-load fx-vercel" : "fx-vercel"}
					dangerouslySetInnerHTML={html(art.draft)}
					key={`copy-${spot === "deploy"}`}
					style={{ opacity: spot === "deploy" ? undefined : 0 }}
				/>
			</g>
		</>
	);
}

/** The invisible, focusable targets over every object, clock and Station. */
function Pickers({
	library,
	hold,
	hover,
}: {
	library: Prop[];
	hold: (id: Pick) => void;
	hover: (id: Pick | null) => void;
}) {
	return (
		<>
			{library.map((item) => (
				<Picker
					hold={hold}
					hover={hover}
					id={item.id}
					key={item.id}
					label={`${item.name}: ${item.does}`}
					point={PROP_AT[item.id]}
				/>
			))}
			<Picker
				hold={hold}
				hover={hover}
				id="clock"
				label="The day clock: when each Station runs, in UTC."
				point={PROP_AT.clock}
			/>
			{STOPS.map((stop) => (
				<Picker
					hold={hold}
					hover={hover}
					id={stop.id}
					key={stop.id}
					label={`${stop.name}, ${when(stop)}: ${stop.does}`}
					point={PICK_AT[stop.id]}
				/>
			))}
		</>
	);
}

/** The names over the figure: every Station's, and the picked object's or the clock's. */
function Labels({
	spot,
	atGate,
	autoMerge,
	shown,
	library,
	now,
}: {
	spot: Leg["at"];
	atGate: boolean;
	autoMerge: boolean;
	shown: Pick | null;
	library: Prop[];
	now: Date | null;
}) {
	return (
		<>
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
		</>
	);
}

/** The notes the tour pins over the scene as the crate reaches main, ships, and comes back for Retest. */
function TourNotes({
	spot,
	slot,
	autoMerge,
	move,
	still,
}: {
	spot: Leg["at"];
	slot: number;
	autoMerge: boolean;
	move: number;
	still: Still;
}) {
	return (
		<>
			{spot === "stock" && <Chip style={pin([slot, SHELF_Y, 26])}>merged into main ✓</Chip>}
			{spot === "deploy" && <Chip style={LABEL_AT.ship}>Vercel deploys main to the site…</Chip>}
			{/* Retest doesn't follow a merge: it waits for its cron, every morning at 05:00 UTC. */}
			{spot === "wake" && (
				<Chip style={LABEL_AT.retest}>05:00 UTC, next morning: the cron starts Retest ⏰</Chip>
			)}
			{spot === "return" && <Chip style={LABEL_AT.retest}>new framework versions: back to CI</Chip>}
			{autoMerge && (
				<Chip border="border-[#2ead33]" style={{ ...LABEL_AT.merge, ...still(fade(true, move)) }}>
					green, merges itself ✓
				</Chip>
			)}
		</>
	);
}

/** What each colour means, and the caption. */
function Legend() {
	return (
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
				Each Station runs on its own; the crate waits at each Gate until someone stamps it. Here,
				that's you. Retest's belt brings every Experiment back from the shelf to CI, and that time
				it merges itself.
			</span>
		</figcaption>
	);
}

/** The plate's readout: the shown Station's schedule, an object's count, the clock's time or main's shelf. */
function readoutOf(
	shown: Pick | null,
	{ s, prop, now, onSite }: { s?: Stop; prop?: Prop; now: Date | null; onSite: string },
): string {
	if (s) {
		return `${s.name} · ${when(s)}`;
	}

	if (prop) {
		return `${prop.name} · ${prop.items.length} in the repo`;
	}

	if (shown === "clock") {
		return `The day clock · ${now ? utc(now) : "UTC"}`;
	}

	return `main · ${onSite}`;
}

/**
 * Where the camera looks: the room picked, or the crate. Wide, it pans along the row the crate is in,
 * the line or the rooms across the aisle; narrow, it frames the crate.
 */
function lookFor({
	held,
	narrow,
	crate,
}: {
	held: Pick | null;
	narrow: boolean;
	crate: k.Point3;
}): k.Point3 {
	if (held) {
		return lookOf(held);
	}

	if (narrow) {
		return crate;
	}

	return [crate[0], crate[1] > 0 ? 20 : -46, 8];
}

/** A short note pinned over the scene for one leg of the tour. */
function Chip({
	style,
	border = "border-foreground",
	children,
}: {
	style?: CSSProperties;
	border?: string;
	children: ReactNode;
}) {
	return (
		<p
			className={`fx-pin -translate-x-1/2 -translate-y-full pointer-events-none absolute whitespace-nowrap rounded-md border bg-card px-1.5 text-[11px] text-foreground shadow-sm ${border}`}
			style={style}
		>
			{children}
		</p>
	);
}

/** A Gate: you beside a barrier across the belt, which lifts once the crate is stamped. */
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
	const [who, color] = runBy(stop);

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

/** Who runs a Station, and in which colour: Claude's model, you at a Gate, or the tool. */
function runBy(stop: Stop): [string, string] {
	if (stop.brain) {
		return [stop.brain.replace("Claude ", ""), "var(--fx-claude)"];
	}

	const main = stop.tools.find((t) => t !== "GitHub Issues") ?? "You";

	return main === "You" ? ["you", "var(--fx-you-line)"] : [main, TOOL_COLOR[main]];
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
			<aside
				aria-live={live(onResume)}
				className="space-y-2 rounded-2xl border bg-card p-4 text-sm"
			>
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
		<aside aria-live={live(onResume)} className="space-y-3 rounded-2xl border bg-card p-4 text-sm">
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

// Announced only once the visitor picks something: the tour swaps the card every few seconds.
const live = (onResume: (() => void) | null) => (onResume ? "polite" : "off");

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
		<aside aria-live={live(onResume)} className="space-y-3 rounded-2xl border bg-card p-4 text-sm">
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
		<aside aria-live={live(onResume)} className="space-y-3 rounded-2xl border bg-card p-4 text-sm">
			<header className="space-y-1">
				<p className="flex items-baseline justify-between gap-2">
					<span className="font-semibold">The day clock</span>
					<span className="font-mono text-muted-foreground text-xs">
						{now ? `now ${utc(now)}` : "UTC"}
					</span>
				</p>
				<p className="text-muted-foreground">
					One turn a day; in the scene its hand follows the tour. The Stations run early, so a draft
					is waiting when you start your day.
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
