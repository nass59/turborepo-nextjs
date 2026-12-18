"use client";

import type { VisualizationProps } from "@workspace/trace";
import type { CSSProperties, ReactNode } from "react";
import { SceneWithPanel } from "@workspace/design-system/components/behind-the-scene";
import { Key } from "@workspace/design-system/components/scene-text";
import { ViewSwitch } from "@workspace/design-system/components/view-switch";
import * as k from "@workspace/iso-kit";
import experiment from "./experiment";
import { ms, stepAt, story, WALK } from "./story";
import Swimlane from "./swimlane";

// World units: x along the hall, y toward the viewer, z up. Built once at module load.
const W = 600;
const H = 330;
// The part of the W × H canvas the scene is drawn in: the frame crops to it so the scene fills the figure.
const VIEW = { x: 84, y: 0, w: 432, h: 330 };
const FLOOR = { x: -156, y: -78, w: 256, d: 124, r: 6 };
const WALL_H = 52;
const BACK = FLOOR.y + 4; // the front face of the back wall
const DESK = { x: -70, y: 4, w: 70, d: 14, r: 1.5 };
const TOP_Z = 28; // the desk top
const AGENT = { x: -36, y: -10 };
const TRAVELLER = { x: -36, y: 34 };
const GATE = { x: -128, y: 34 }; // where the traveller waits, under the gate sign
const SCALE = { x: 6, y: 4, w: 22, d: 18, r: 1.2 };
const SCALE_Z = 7;
const BELT = { x: 8, y: BACK, w: 18, d: SCALE.y - BACK, r: 0.6 };
const HATCH = { x: 6, w: 22, h: 24 }; // the opening in the back wall the belt runs through
const BAG = { x: 11, y: 8, w: 12, d: 8, r: 1.2 };
const BAG_H = 14;
const RIDE = BACK + 2 - BAG.y; // the bag's trip along y, from the scale into the hatch
const COUNTER = { x: -14, y: 11, r: 3, z: TOP_Z };

const P = k.fitProjection(
	[...k.boxCorners(FLOOR, -6, 0), [FLOOR.x, FLOOR.y, WALL_H], [FLOOR.x + FLOOR.w, FLOOR.y, WALL_H]],
	W,
	H,
	{ pad: 4, azimuth: 36 },
);
const at = (x: number, y: number, z: number) => k.iso([x, y, z], P);
const S = k.solidSvg;
const L = k.lineSvg;
const D = k.dotsSvg;
const box = (
	x: number,
	y: number,
	w: number,
	d: number,
	z: number,
	h: number,
	tone: k.Tone = "mid",
	bevel = 0.4,
) => S(k.slabOf({ x, y, w, d, r: 0.8 }, z, h, P, 3, bevel), { tone });

function hall() {
	const out = [`<path class="iso-halo" d="${k.haloOf(FLOOR, -6, 6, P)}"/>`];
	out.push(S(k.slabOf(FLOOR, -6, 6, P, 6, 1), { tone: "mid" }));
	const tiles = [];

	for (let x = FLOOR.x + 24; x < FLOOR.x + FLOOR.w; x += 24) {
		tiles.push(k.lineOnTop([x, BACK], [x, FLOOR.y + FLOOR.d], 0, P));
	}

	for (let y = FLOOR.y + 28; y < FLOOR.y + FLOOR.d; y += 24) {
		tiles.push(k.lineOnTop([FLOOR.x + 4, y], [FLOOR.x + FLOOR.w, y], 0, P));
	}

	out.push(L(tiles.join(""), { tone: "faint" }));
	// The back wall, in two pieces around the baggage hatch, and the left wall.
	out.push(box(FLOOR.x, FLOOR.y, HATCH.x - FLOOR.x, 4, 0, WALL_H, "mid", 0.6));
	out.push(box(HATCH.x, FLOOR.y, HATCH.w, 4, HATCH.h, WALL_H - HATCH.h, "mid", 0.6));
	const right = HATCH.x + HATCH.w;
	out.push(box(right, FLOOR.y, FLOOR.x + FLOOR.w - right, 4, 0, WALL_H, "mid", 0.6));
	out.push(box(FLOOR.x, BACK, 4, FLOOR.d - 4, 0, WALL_H, "mid", 0.6));
	out.push(L(k.lineOnTop([FLOOR.x + 4, BACK], [HATCH.x, BACK], 4, P), { tone: "lo" }));
	out.push(L(k.lineOnTop([right, BACK], [FLOOR.x + FLOOR.w, BACK], 4, P), { tone: "lo" }));
	out.push(
		D(
			[-120, -60, 60].map((x) => at(x, BACK, WALL_H - 6)),
			{ size: 0.5 },
		),
	);
	// The terminal's sign over the desks: the Experiment's title.
	const sign = { x: -96, y: BACK, w: 84, d: 1.4, r: 0.4 };
	out.push(S(k.slabOf(sign, 37, 11, P, 3, 0.3), { tone: "mid" }));
	out.push(
		k.faceTextSvg(
			k.sideMatrix([sign.x + sign.w / 2, sign.y + sign.d], 40.6, P, "left"),
			experiment.title.toUpperCase(),
			{ size: 5, tone: "lo", anchor: "middle" },
		),
	);
	// A departures board on the right of the back wall: rows of flights.
	const board = { x: 44, y: BACK, w: 48, d: 1.6, r: 0.5 };
	out.push(S(k.slabOf(board, 18, 26, P, 3, 0.4), { tone: "lo" }));
	const rows = [];

	for (let z = 22; z < 42; z += 4) {
		rows.push(k.segment([board.x + 4, BACK + board.d, z], [board.x + 24, BACK + board.d, z], P));
		rows.push(k.segment([board.x + 30, BACK + board.d, z], [board.x + 44, BACK + board.d, z], P));
	}

	out.push(L(rows.join(""), { tone: "mid", free: true }));
	// The gate sign on the left wall, and a row of seats under it.
	const gate = { x: FLOOR.x + 4, y: 18, w: 1.4, d: 30, r: 0.4 };
	out.push(S(k.slabOf(gate, 36, 10, P, 2, 0.3), { tone: "mid" }));
	out.push(
		k.faceTextSvg(k.sideMatrix([gate.x + gate.w, gate.y + gate.d / 2], 39, P, "right"), "GATE 4", {
			size: 4.4,
			tone: "lo",
			anchor: "middle",
		}),
	);

	for (const y of [-40, -28, -16]) {
		out.push(box(FLOOR.x + 6, y, 10, 10, 0, 9, "mid", 0.5));
		out.push(box(FLOOR.x + 6, y, 3, 10, 9, 10, "mid", 0.5));
	}

	return out.join("");
}

function hatch() {
	// The opening in the back wall, its frame, and the rubber flaps the bags push through.
	const { x, w, h } = HATCH;
	const out = [
		S(k.slabOf({ x, y: FLOOR.y, w, d: 4, r: 0.2 }, 0, h, P, 2), { tone: "lo", crease: "none" }),
	];
	const flaps = [];

	for (let fx = x + 2.5; fx < x + w; fx += 2.5) {
		flaps.push(k.segment([fx, BACK, h - 1], [fx, BACK, 9], P));
	}

	out.push(L(flaps.join(""), { tone: "mid" }));
	out.push(box(x - 2, BACK, 2, 1.6, 0, h + 2, "mid", 0.3));
	out.push(box(x + w, BACK, 2, 1.6, 0, h + 2, "mid", 0.3));
	out.push(box(x - 2, BACK, w + 4, 1.6, h, 2, "mid", 0.3));
	// A warning stripe over the hatch: the belt is moving.
	out.push(L(k.segment([x, BACK + 1.6, h + 1], [x + w, BACK + 1.6, h + 1], P), { tone: "lo" }));

	return out.join("");
}

function belt() {
	// The conveyor from the scale to the hatch: a frame on legs, its belt and the rollers under it.
	const out: string[] = [];

	for (const y of [BELT.y + 6, BELT.y + BELT.d / 2, BELT.y + BELT.d - 4]) {
		out.push(box(BELT.x + 1, y, 2, 2, 0, SCALE_Z - 2));
		out.push(box(BELT.x + BELT.w - 3, y, 2, 2, 0, SCALE_Z - 2));
	}

	out.push(S(k.slabOf(BELT, SCALE_Z - 2, 2, P, 3, 0.3), { tone: "mid" }));
	out.push(S(k.slabOf(k.insetPlan(BELT, 1.2), SCALE_Z, 0.4, P, 3), { tone: "lo", crease: "none" }));
	const slats = [];

	for (let y = BELT.y + 4; y < BELT.y + BELT.d - 1; y += 4) {
		slats.push(k.lineOnTop([BELT.x + 1.2, y], [BELT.x + BELT.w - 1.2, y], SCALE_Z + 0.4, P));
	}

	out.push(L(slats.join(""), { tone: "faint" }));

	return out.join("");
}

function scale() {
	// The bag scale beside the desk: a low plinth, a steel plate and a little display.
	const out = [S(k.slabOf(SCALE, 0, SCALE_Z - 1, P, 3, 0.6), { tone: "mid" })];
	out.push(L(k.sideSeam(SCALE, 3, P), { tone: "faint" }));
	out.push(S(k.slabOf(k.insetPlan(SCALE, 1), SCALE_Z - 1, 1, P, 3, 0.3), { tone: "hi" }));
	const face = SCALE.y + SCALE.d;
	out.push(
		S(k.slabOf({ x: SCALE.x + 6, y: face, w: 10, d: 0.6, r: 0.2 }, 1.5, 3, P, 2), { tone: "lo" }),
	);

	return out.join("");
}

function bag() {
	// The traveller's suitcase: a hard shell with ribs, a handle and two wheels.
	const out = [
		`<path class="iso-halo" d="${k.haloOf(BAG, SCALE_Z, 0.1, P)}" style="filter:blur(2px)"/>`,
		S(k.slabOf(BAG, SCALE_Z, BAG_H, P, 4, 0.8), { tone: "hi" }),
	];
	const face = BAG.y + BAG.d;

	for (const x of [BAG.x + 3, BAG.x + 6, BAG.x + 9]) {
		out.push(
			L(k.segment([x, face, SCALE_Z + 2], [x, face, SCALE_Z + BAG_H - 2], P), { tone: "mid" }),
		);
	}

	out.push(
		S(k.slabOf({ x: BAG.x + 3.5, y: BAG.y + 3, w: 5, d: 2, r: 0.6 }, SCALE_Z + BAG_H, 1.6, P, 2), {
			tone: "mid",
		}),
	);

	return `<g class="desk-after">${out.join("")}</g>`;
}

function agent() {
	// The check-in agent: a robot on a weighted base, with a visor and a peaked cap.
	const { x, y } = AGENT;

	return [
		`<path class="iso-halo" d="${k.haloOf({ x: x - 6, y: y - 6, w: 12, d: 12, r: 6 }, 0, 0.1, P)}" style="filter:blur(3px)"/>`,
		S(k.cylinder(x, y, 6, 0, 3, P, 32, 0.6), { tone: "mid" }),
		S(k.cylinder(x, y, 2, 3, 8, P, 18), { tone: "mid", crease: "none" }),
		S(k.cylinder(x, y, 5, 11, 18, P, 32, 0.8), { tone: "hi" }),
		L(k.sideArc(x, y, 5, 20, P, 20), { tone: "faint" }),
		S(k.cylinder(x, y, 1.6, 29, 2, P, 14), { tone: "mid", crease: "none" }),
		S(k.cylinder(x, y, 4.2, 31, 8, P, 28, 1.2), { tone: "hi" }),
		L(k.sideArc(x, y, 4.2, 35.5, P, 16), { tone: "lit" }),
		S(k.cylinder(x, y, 4.6, 39, 1.2, P, 28, 0.3), { tone: "lo" }),
		S(k.slabOf({ x: x - 3, y: y + 3, w: 6, d: 3, r: 0.8 }, 39, 0.6, P, 2), { tone: "lo" }),
		D([at(x, y + 5, 24)], { size: 0.5 }),
	].join("");
}

function desk() {
	const out = [S(k.slabOf(DESK, 0, TOP_Z - 2, P, 3, 0.6), { tone: "mid" })];
	out.push(L(k.sideSeam(DESK, 6, P), { tone: "faint" }));
	const face = DESK.y + DESK.d;

	for (const x of [DESK.x + 23, DESK.x + 47]) {
		out.push(L(k.segment([x, face, 8], [x, face, TOP_Z - 4], P), { tone: "faint" }));
	}

	out.push(S(k.slabOf(k.insetPlan(DESK, -1.5), TOP_Z - 2, 2, P, 3, 0.5), { tone: "mid" }));
	// A screen and keyboard for the agent, and a printer for boarding passes.
	out.push(
		S(k.slabOf({ x: -60, y: 6, w: 16, d: 3, r: 0.5 }, TOP_Z, 11, P, 2, 0.4), { tone: "mid" }),
	);
	out.push(S(k.slabOf({ x: -58, y: 11, w: 12, d: 5, r: 0.6 }, TOP_Z, 1, P, 2), { tone: "lo" }));
	out.push(S(k.slabOf({ x: -30, y: 7, w: 10, d: 9, r: 1 }, TOP_Z, 4, P, 3, 0.4), { tone: "mid" }));
	out.push(L(k.lineOnTop([-28, 15], [-22, 15], TOP_Z + 4, P), { tone: "lo" }));
	// The tally counter the agent clicks once per traveller, on its round base.
	out.push(
		S(k.cylinder(COUNTER.x, COUNTER.y, COUNTER.r + 1, TOP_Z, 1.2, P, 28, 0.3), { tone: "mid" }),
	);

	return out.join("");
}

const counter = (clicked: boolean) =>
	`<g class="${clicked ? "desk-after" : ""}">${S(k.cylinder(COUNTER.x, COUNTER.y, COUNTER.r, TOP_Z + 1.2, 3, P, 24, 0.6), { tone: "hi", lit: clicked })}${S(k.cylinder(COUNTER.x, COUNTER.y, 0.9, TOP_Z + 4.2, 1.6, P, 12), { tone: "mid", crease: "none" })}</g>`;

function traveller() {
	// The traveller: shoes, legs, a coat, arms at the sides and a head.
	const { x, y } = TRAVELLER;
	const out = [
		`<path class="iso-halo" d="${k.haloOf({ x: x - 6, y: y - 4, w: 12, d: 8, r: 4 }, 0, 0.1, P)}" style="filter:blur(3px)"/>`,
	];

	for (const dx of [-2.4, 2.4]) {
		out.push(
			S(k.slabOf({ x: x + dx - 1.6, y: y - 3.4, w: 3.2, d: 5, r: 1.2 }, 0, 1.8, P, 3), {
				tone: "lo",
			}),
		);
		out.push(S(k.cylinder(x + dx, y, 1.5, 1.8, 16, P, 14), { tone: "mid", crease: "none" }));
	}

	out.push(
		S(k.slabOf({ x: x - 5.2, y: y - 2.8, w: 10.4, d: 5.6, r: 2.6 }, 17, 15, P, 6, 0.8), {
			tone: "mid",
		}),
	);
	out.push(L(k.segment([x, y + 2.8, 18], [x, y + 2.8, 31], P), { tone: "faint" }));

	for (const dx of [-6.2, 6.2]) {
		out.push(S(k.cylinder(x + dx, y, 1.3, 19, 12, P, 12), { tone: "mid", crease: "none" }));
	}

	out.push(S(k.cylinder(x, y, 1.4, 32, 1.6, P, 12), { tone: "mid", crease: "none" }));
	out.push(S(k.cylinder(x, y, 3.4, 33.6, 7, P, 28, 1.4), { tone: "hi" }));
	out.push(S(k.cylinder(x, y + 0.6, 3.6, 39.2, 2.2, P, 28, 1.1), { tone: "lo" }));

	return out.join("");
}

// The boarding pass, held up in front of the traveller's coat once the response is in.
const PASS = `<g class="desk-response">${S(k.slabOf({ x: TRAVELLER.x + 4, y: TRAVELLER.y + 3, w: 7, d: 0.6, r: 0.3 }, 22, 5, P, 2), { tone: "hi" })}</g>`;

const ART = {
	hall: hall(),
	hatch: hatch(),
	belt: belt(),
	scale: scale(),
	bag: bag(),
	agent: agent(),
	desk: desk(),
	traveller: traveller(),
};

const html = (markup: string) => ({ __html: markup });
const along = (by: k.Point3) => {
	const [x, y] = k.axisVector(P, by);

	return `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
};

// Where each speech bubble points, as a share of the figure.
const pin = (x: number, y: number, z: number): CSSProperties => {
	const [px, py] = k.iso([x, y, z], P);

	return {
		left: `${((px - VIEW.x) / VIEW.w) * 100}%`,
		top: `${((py - VIEW.y) / VIEW.h) * 100}%`,
	};
};

const SAYS = {
	traveller: pin(TRAVELLER.x, TRAVELLER.y, 46),
	gate: pin(GATE.x, GATE.y, 46),
	agent: pin(AGENT.x, AGENT.y, 46),
	hatch: pin(HATCH.x + HATCH.w / 2, BACK, HATCH.h + 8),
};
// One colour per kind of content, shared with the legend: the response, and the chores run after it.
const TINT_CSS = `
.iso{--desk-response:#00696c;--desk-after:var(--primary);--desk-after-line:color-mix(in oklab,var(--primary) 55%,#000)}
.dark .iso{--desk-response:#7dd5d7;--desk-after-line:var(--primary)}
.desk-response{--tint:var(--desk-response);--tint-line:var(--desk-response)}
.desk-after{--tint:var(--desk-after);--tint-line:var(--desk-after-line)}
.desk-response,.desk-after{
  --anatomy-paper:color-mix(in oklab,var(--tint) 14%,var(--anatomy-card));--anatomy-face:var(--anatomy-paper);
  --anatomy-top:color-mix(in oklab,var(--tint) 30%,var(--anatomy-card));--anatomy-lit-top:var(--anatomy-top);
  --anatomy-shade-0:color-mix(in oklab,var(--tint) 46%,var(--anatomy-card));--anatomy-shade-1:color-mix(in oklab,var(--tint) 40%,var(--anatomy-card));
  --anatomy-shade-2:color-mix(in oklab,var(--tint) 34%,var(--anatomy-card));--anatomy-shade-3:color-mix(in oklab,var(--tint) 28%,var(--anatomy-card));
  --anatomy-lit-shade:var(--anatomy-shade-1);
  --anatomy-hi:var(--tint-line);--anatomy-mid:var(--tint-line);--anatomy-lo:color-mix(in oklab,var(--tint-line) 60%,var(--anatomy-card));--anatomy-lit:var(--tint-line)}
.iso .iso-plate{padding:40px 8px 44px}`;

const ease = "cubic-bezier(0.77, 0, 0.175, 1)";
// Transitions, not keyframes: stepping quickly retargets the motion instead of queueing it.
// Important, so it beats the inline `transition` each moving part sets.
const motion = "motion-reduce:transition-none!";
const glide = (duration: number, easing = ease): CSSProperties => ({
	transition: `transform ${duration}ms ${easing}, opacity 300ms ease`,
});

// The tints serve both views, so the wrapper renders them once.
const tints = (
	<style href="anatomy-iso-check-in" precedence="default">
		{k.ISO_CSS + TINT_CSS}
	</style>
);

/** Two views of the same Step and Trace, one at a time: the Analogy (the check-in desk) and the Technical view (a swimlane of the order). */
export default function Visualization(props: VisualizationProps) {
	return (
		<div className="iso w-full">
			{tints}
			<ViewSwitch analogy={<CheckIn {...props} />} technical={<Swimlane {...props} />} />
		</div>
	);
}

/**
 * An airport check-in desk. The traveller puts a bag on the scale (the order) and leaves with a boarding
 * pass (the response). Only then does the agent click the counter (the visit counted) while the bag
 * rides the belt through the hatch to the plane (the email sent).
 */
function CheckIn(props: VisualizationProps) {
	const {
		stage,
		answered,
		counted,
		loaded,
		confirmed,
		ride,
		rideMs,
		responseT,
		emailT,
		behind,
		readout,
	} = story(props);
	const gone = answered; // the traveller leaves for the gate as soon as the pass is in hand

	return (
		<figure className="iso flex w-full max-w-[80rem] flex-col items-center gap-6">
			<div className="iso-plate w-full">
				<div aria-hidden="true" className="iso-plate-corners">
					<span className="iso-plate-corner" data-corner="fig">
						Fig 1
					</span>
					<span className="iso-plate-corner" data-corner="title">
						One bag, two chores
					</span>
					<span className="iso-plate-corner" data-corner="hint">
						← → step the order
					</span>
					<span className="iso-plate-corner" data-corner="readout">
						{readout}
					</span>
				</div>
				<SceneWithPanel rows={behind} stage={stage}>
					<div className="relative">
						<svg
							aria-label={`An airport check-in desk. A traveller checks a bag and leaves with a boarding pass at ${ms(responseT)}. Only then does the agent click the traveller counter, while the bag rides the belt to the plane, through the hatch at ${ms(emailT)}. Now: ${readout}.`}
							className="iso-svg"
							role="img"
							viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
						>
							<g dangerouslySetInnerHTML={html(ART.hall + ART.hatch + ART.belt + ART.scale)} />
							<g
								className={motion}
								style={{
									// The bag fades only once its ride has reached the hatch.
									transition: `transform ${rideMs}ms linear, opacity 300ms ease ${loaded ? rideMs : 0}ms`,
									transform: along([0, RIDE * ride, 0]),
									opacity: loaded ? 0 : 1,
								}}
								dangerouslySetInnerHTML={html(ART.bag)}
							/>
							<g dangerouslySetInnerHTML={html(ART.agent + ART.desk + counter(counted))} />
							<g
								className={motion}
								style={{
									...glide(WALK),
									transform: along(gone ? [GATE.x - TRAVELLER.x, 0, 0] : [0, 0, 0]),
								}}
							>
								<g dangerouslySetInnerHTML={html(ART.traveller)} />
								<g
									className={motion}
									style={{ ...glide(300), opacity: answered ? 1 : 0 }}
									dangerouslySetInnerHTML={html(PASS)}
								/>
							</g>
						</svg>
						{/* Speech bubbles: HTML over the figure, so the words stay readable at any size. */}
						<Say at={SAYS.traveller} on={stage === stepAt("order")}>
							One bag to check, please.
						</Say>
						<Say at={SAYS.agent} on={stage === stepAt("response")}>
							<b className="text-[var(--desk-response)]">
								{confirmed.charAt(0).toUpperCase() + confirmed.slice(1)}!
							</b>{" "}
							Here's your boarding pass.
						</Say>
						<Say at={SAYS.gate} delay={WALK} on={stage === stepAt("response")}>
							Off to the gate!
						</Say>
						<Say at={SAYS.agent} on={stage === stepAt("visit")}>
							<b className="rounded bg-primary/40 px-1">Click:</b> one more traveller.
						</Say>
						<Say at={SAYS.hatch} delay={rideMs} on={stage === stepAt("email")}>
							<b className="rounded bg-primary/40 px-1">Bag on board</b>
						</Say>
						<Say at={SAYS.gate} delay={rideMs} on={stage === stepAt("email")}>
							I'm already at the gate.
						</Say>
					</div>
				</SceneWithPanel>
			</div>
			<figcaption className="iso-legend">
				<span className="iso-keys">
					<Key color="var(--desk-response)">
						Response: the boarding pass, order confirmed, there at {ms(responseT)}
					</Key>
					<Key color="var(--desk-after)">
						after(): the counter and the bag, run once the response is gone, done at {ms(emailT)}
					</Key>
				</span>
				<span className="iso-caption">
					The traveller is the visitor's browser: it leaves with the pass and never waits for the
					bag.
				</span>
			</figcaption>
		</figure>
	);
}

function Say({
	at,
	on,
	delay = 0,
	children,
}: {
	at: CSSProperties;
	on: boolean;
	delay?: number;
	children: ReactNode;
}) {
	return (
		<p
			aria-hidden={!on}
			className="-translate-x-1/2 -translate-y-full pointer-events-none absolute whitespace-nowrap rounded-lg border bg-card px-2 py-1 text-foreground text-xs shadow-md transition-opacity duration-300 motion-reduce:transition-none"
			style={{ ...at, opacity: on ? 1 : 0, transitionDelay: `${on ? delay : 0}ms` }}
		>
			{children}
		</p>
	);
}
