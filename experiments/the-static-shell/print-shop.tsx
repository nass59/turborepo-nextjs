"use client";

import type { TraceEvent, VisualizationProps } from "@workspace/trace";
import type { CSSProperties } from "react";
import * as k from "./iso/iso-kit";
import { MiniPage } from "./swimlane";

// World units, x along the conveyor, y toward the viewer, z up. Built once at module load.
const W = 600;
const H = 360;
const BENCH = { x: -184, y: -80, w: 340, d: 120, r: 8 };
const BELT_Z = 22; // belt, bed and top of the stack share one height
const BELT = { x: -130, w: 262 };
const RAIL = 21;
const SHEET = { x: -17, y: -14, w: 34, d: 28, r: 1 };
const SLOT = { x: 2, y: -10, w: 12, d: 20, r: 0.6 };
const SLIP = { x: -6, y: -10, w: 12, d: 20, r: 0.6 };
const STACK = -151; // stack centre x: the shell sheets, printed at build
const SEAT = 108; // sheet centre x at the visitor's end
const PX = -70; // the press, beside the belt
const PY = -54;
const HEAD_Z = 60;
const DIE_Z = 38; // stamp face at rest; it comes down onto the slip
const DIAL = { x: PX - 13, y: PY, r: 7, z: HEAD_Z + 10 + 1.6 };
const TURN_MS = 1000; // one turn of the needle

const P = k.fitProjection(
	[...k.boxCorners(BENCH, -15, 0), [PX, PY, 76], [-172, 14, 32], [146, 0, 34]],
	W,
	H,
	{ pad: 26, azimuth: 38 },
);
const at = (x: number, y: number, z: number) => k.iso([x, y, z], P);
const S = k.solidSvg;
const L = k.lineSvg;
const D = k.dotsSvg;
const shift = (plan: k.Plan, dx: number, dy: number) => ({
	...plan,
	x: plan.x + dx,
	y: plan.y + dy,
});

function bench() {
	const out = [`<path class="iso-halo" d="${k.haloOf(BENCH, -15, 10, P)}"/>`];
	for (const [x, y] of k.corners(BENCH, 20)) {
		out.push(S(k.cylinder(x, y, 7, -15, 1.6, P, 28), { tone: "lo" }));
		out.push(S(k.cylinder(x, y, 5.4, -13.4, 3.4, P, 28), { tone: "mid" }));
	}
	out.push(S(k.slabOf(BENCH, -10, 10, P, 8, 1.6), { tone: "mid" }));
	out.push(L(k.planOutline(k.insetPlan(BENCH, 5), 0, P), { tone: "lo" }));
	const screws = k.corners(BENCH, 10);
	out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join(""), { tone: "lo" }));
	out.push(
		D(
			screws.map(([x, y]) => at(x, y, 0)),
			{ size: 0.5 },
		),
	);
	// The front ruler: one major tick per conveyor station.
	const strip = { x: -150, y: BENCH.y + BENCH.d - 14, w: 290, d: 7, r: 1 };
	out.push(S(k.slabOf(strip, 0, 0.6, P, 3), { tone: "lo", crease: "none" }));
	const ticks = k.topTicks(
		strip.x + 4,
		strip.x + strip.w - 4,
		5,
		5,
		strip.y + 0.8,
		0.6,
		[2, 3.6],
		P,
	);
	out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
	return out.join("");
}

function press() {
	const out: string[] = [];
	const bed = { x: PX - 26, y: PY - 16, w: 52, d: 32, r: 3 };
	out.push(S(k.slabOf(bed, 0, BELT_Z - 3, P, 6, 0.8), { tone: "mid" }));
	out.push(S(k.slabOf(k.insetPlan(bed, 1.5), BELT_Z - 3, 3, P, 6, 0.6), { tone: "mid" }));
	out.push(
		L(k.planOutline(shift(k.insetPlan(SLIP, -2.5), PX, PY), BELT_Z, P, 3), { tone: "lo" }),
		D(
			k.corners(bed, 4).map(([x, y]) => at(x, y, BELT_Z)),
			{ size: 0.45 },
		),
	);
	// The ink pad on the bed, its lid hinged open at the back.
	const pad = { x: PX + 8, y: PY - 15, w: 10, d: 6, r: 1 };
	out.push(S(k.slabOf(pad, BELT_Z, 2.4, P, 3, 0.4), { tone: "lo" }));
	out.push(
		S(k.slabOf(k.insetPlan(pad, 1.4), BELT_Z + 2.4, 0.4, P, 3), { tone: "hi", crease: "none" }),
	);
	return out.join("");
}

const post = (x: number) =>
	[
		S(k.cylinder(x, PY, 4.6, BELT_Z, 2, P, 24), { tone: "mid" }),
		S(k.cylinder(x, PY, 3, BELT_Z + 2, HEAD_Z - BELT_Z - 2, P, 24), {
			tone: "mid",
			crease: "none",
		}),
		L([34, 46].map((z) => k.sideArc(x, PY, 3, z, P, 14)).join(""), { tone: "faint" }),
	].join("");

function head() {
	const out: string[] = [];
	const plan = { x: PX - 26, y: PY - 10, w: 52, d: 20, r: 3 };
	out.push(S(k.slabOf(plan, HEAD_Z, 10, P, 6, 0.8), { tone: "mid" }));
	out.push(L(k.sideSeam(plan, HEAD_Z + 5, P), { tone: "faint" }));
	out.push(
		D(
			[PX - 21, PX + 21].map((x) => at(x, PY, HEAD_Z + 10)),
			{ size: 0.5 },
		),
	);
	// Rod guide and its knurled lock on the head's top.
	out.push(S(k.cylinder(PX, PY, 4.6, HEAD_Z + 10, 3, P, 28), { tone: "mid" }));
	out.push(L(k.knurl(PX, PY, 4.6, HEAD_Z + 10, HEAD_Z + 13, 30, P), { tone: "lo" }));
	out.push(S(k.cylinder(PX, PY, 2, HEAD_Z + 13, 3, P, 18), { tone: "mid" }));
	// The dial that counts the stamp's milliseconds.
	out.push(
		S(k.cylinder(DIAL.x, DIAL.y, DIAL.r + 1, HEAD_Z + 10, 1.6, P, 48, 0.4), {
			tone: "hi",
			crease: "lo",
		}),
	);
	out.push(L(k.ring(DIAL.x, DIAL.y, DIAL.r - 0.8, DIAL.z, P, 48), { tone: "lo" }));
	const ticks = k.radialTicks(DIAL.x, DIAL.y, DIAL.r - 0.8, 50, 5, DIAL.z, [0.9, 1.9], P);
	out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
	out.push(L(k.ring(DIAL.x, DIAL.y, 0.9, DIAL.z, P, 12), { tone: "mid" }));
	return out.join("");
}

function stamp() {
	// Origin at the press centre; the group moves only in z. Painted bottom to top.
	return [
		S(k.slabOf(shift(SLIP, PX, PY), DIE_Z, 1.4, P, 3), { tone: "hi", lit: true }),
		S(k.slabOf(shift(k.insetPlan(SLIP, -1.4), PX, PY), DIE_Z + 1.4, 4, P, 3, 0.5), { tone: "mid" }),
		S(k.cylinder(PX, PY, 3.6, DIE_Z + 5.4, 1.6, P, 24), { tone: "mid" }),
		S(k.cylinder(PX, PY, 1.8, DIE_Z + 7, HEAD_Z + 4 - DIE_Z - 7, P, 18), {
			tone: "mid",
			crease: "none",
		}),
	].join("");
}

function conveyor() {
	const back: string[] = [];
	const front: string[] = [];
	for (const x of [BELT.x + 10, BELT.x + BELT.w - 10]) {
		for (const y of [-RAIL - 2, RAIL + 2]) {
			const leg = S(k.slabOf({ x: x - 2.5, y: y - 2, w: 5, d: 4, r: 0.8 }, 0, BELT_Z - 12, P, 3), {
				tone: "mid",
			});
			(y < 0 ? back : front).push(leg);
		}
	}
	const rail = (y: number) => ({ x: BELT.x, y, w: BELT.w, d: 4, r: 1 });
	back.push(S(k.slabOf(rail(-RAIL - 4), BELT_Z - 12, 12, P, 3, 0.4), { tone: "mid" }));
	back.push(
		S(
			k.slabOf({ x: BELT.x + 1, y: -RAIL, w: BELT.w - 2, d: RAIL * 2, r: 2 }, BELT_Z - 2, 2, P, 4),
			{ tone: "lo" },
		),
	);
	const slats = [];
	for (let x = BELT.x + 6; x < BELT.x + BELT.w - 2; x += 8)
		slats.push(k.lineOnTop([x, -RAIL], [x, RAIL], BELT_Z, P));
	back.push(L(slats.join(""), { tone: "faint" }));
	const near = rail(RAIL);
	front.push(S(k.slabOf(near, BELT_Z - 12, 12, P, 3, 0.4), { tone: "mid" }));
	// Rollers show their ends on the near rail; screws hold it to the legs.
	const face = RAIL + 4;
	for (const x of [BELT.x + 5, BELT.x + BELT.w - 5]) {
		front.push(L(k.sideRing([x, face, BELT_Z - 5], 3.4, "y", P), { tone: "lo" }));
		front.push(D([at(x, face, BELT_Z - 5)], { size: 0.6 }));
	}
	const ticks = k.sideTicks(BELT.x + 14, BELT.x + BELT.w - 14, 4, 5, face, BELT_Z, [1.6, 3.4], P);
	front.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
	front.push(
		D(
			[BELT.x + 10, BELT.x + BELT.w - 10].map((x) => at(x, face, BELT_Z - 9)),
			{ size: 0.5 },
		),
	);
	return { back: back.join(""), front: front.join("") };
}

function magazine() {
	const out: string[] = [];
	const base = { x: STACK - 20, y: -18, w: 40, d: 36, r: 2 };
	out.push(S(k.slabOf(base, 0, 8, P, 4, 0.6), { tone: "mid" }));
	out.push(L(k.sideSeam(base, 4, P), { tone: "faint" }));
	// Guides at the back and the far end; the near end is open toward the belt.
	for (const [x, y] of [
		[STACK - 19, -10],
		[STACK - 8, -16],
		[STACK + 8, -16],
	] as const) {
		out.push(S(k.cylinder(x, y, 1.4, 8, 24, P, 14), { tone: "mid", crease: "none" }));
		out.push(S(k.cylinder(x, y, 2, 32, 1.2, P, 14), { tone: "mid" }));
	}
	// Ten sheets printed at next build: each a real slab, the top one is the next to go.
	for (let i = 0; i < 10; i++) {
		out.push(
			S(k.slabOf(shift(SHEET, STACK + (i % 2) * 0.4, 0), 8 + i * 1.4, 1.4, P, 2), {
				tone: i % 2 ? "mid" : "lo",
				crease: "none",
			}),
		);
	}
	return out.join("");
}

function magazineFront() {
	const out: string[] = [];
	out.push(S(k.cylinder(STACK - 19, 10, 1.4, 8, 24, P, 14), { tone: "mid", crease: "none" }));
	out.push(S(k.cylinder(STACK - 19, 10, 2, 32, 1.2, P, 14), { tone: "mid" }));
	// The one engraved word: these sheets were printed at build time.
	const plate = { x: STACK - 12, y: 18, w: 24, d: 0.8, r: 0.3 };
	out.push(S(k.slabOf(plate, 1.4, 5, P, 2), { tone: "lo", crease: "none" }));
	out.push(
		k.faceTextSvg(k.sideMatrix([STACK, 18.8], 4.9, P, "left"), "BUILD", {
			size: 3,
			tone: "mid",
			anchor: "middle",
		}),
	);
	out.push(D([at(STACK - 10.5, 18.8, 3.9), at(STACK + 10.5, 18.8, 3.9)], { size: 0.4 }));
	return out.join("");
}

function stop() {
	// The visitor's end: a stop the sheet comes to rest against, and a lamp for "response complete".
	const x = BELT.x + BELT.w;
	const out: string[] = [];
	out.push(
		S(k.slabOf({ x, y: -RAIL - 4, w: 5, d: RAIL * 2 + 8, r: 1 }, BELT_Z - 12, 18, P, 3, 0.5), {
			tone: "mid",
		}),
	);
	out.push(
		D(
			[-RAIL, RAIL].map((y) => at(x + 2.5, y, BELT_Z + 6)),
			{ size: 0.5 },
		),
	);
	out.push(S(k.cylinder(x + 2.5, RAIL - 4, 3, BELT_Z + 6, 2, P, 24), { tone: "mid" }));
	return out.join("");
}

const lamp = (on: boolean) =>
	S(k.cylinder(BELT.x + BELT.w + 2.5, RAIL - 4, 2.2, BELT_Z + 8, 2.6, P, 24), {
		tone: on ? "hi" : "lo",
		lit: on,
	});

function sheet() {
	const top = BELT_Z + 1.2;
	const out = [S(k.slabOf(shift(SHEET, STACK, 0), BELT_Z, 1.2, P, 2), { tone: "hi" })];
	// Printed at build: the product name and price, as rule lines of text.
	const rows = [
		[-13, 18],
		[-10, 12],
		[-6, 20],
	] as const;
	for (const [x, length] of rows) {
		out.push(
			L(k.lineOnTop([STACK + x, -10], [STACK + x, -10 + length], top, P), {
				tone: "mid",
				free: true,
			}),
		);
	}
	return { body: out.join(""), slot: k.planOutline(shift(SLOT, STACK, 0), top, P, 3) };
}

function slip() {
	const plan = shift(SLIP, PX, PY);
	const top = BELT_Z + 0.8;
	const ink = [-3, 0, 3]
		.map((dx) => k.lineOnTop([PX + dx, PY - 7], [PX + dx, PY + 7 - Math.abs(dx)], top, P))
		.join("");
	return { body: S(k.slabOf(plan, BELT_Z, 0.8, P, 2), { tone: "hi" }), ink };
}

const ART = {
	bench: bench(),
	press: press(),
	postBack: post(PX - 20),
	postFront: post(PX + 20),
	head: head(),
	stamp: stamp(),
	conveyor: conveyor(),
	magazine: magazine(),
	magazineFront: magazineFront(),
	stop: stop(),
	sheet: sheet(),
	slip: slip(),
};
const DIAL_AT = k.topMatrix([DIAL.x, DIAL.y], DIAL.z + 0.2, P);
const SLOT_FROM: k.Point3 = [SEAT + 8 - PX, 0, 1.2];

const html = (markup: string) => ({ __html: markup });
const along = (by: k.Point3) => {
	const [x, y] = k.axisVector(P, by);
	return `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
};
const ms = (t: number) => `${Math.round(t)} ms`;
const ease = "cubic-bezier(0.77, 0, 0.175, 1)";
// Transitions, not keyframes: stepping quickly retargets the motion instead of queueing it.
const motion = "motion-reduce:transition-none";
const glide = (duration: number, delay = 0): CSSProperties => ({
	transition: `transform ${duration}ms ${ease} ${delay}ms, opacity 300ms ease ${delay}ms`,
});

/** A print shop: the shell is a pre-printed sheet, the stock count a slip the stamp inks for this request. */
export default function PrintShop({ trace, step, vocabulary }: VisualizationProps) {
	const find = (type: string) => trace.events.find((e) => e.type === type);
	const seen = (e?: TraceEvent) => Boolean(e) && trace.events.indexOf(e as TraceEvent) <= step.at;
	const shell = find("shell-received");
	const hole = find("hole-received");
	const done = find("response-end");
	const now = trace.events[step.at]?.t ?? 0;
	const text = (e: TraceEvent | undefined, key: string) => String(e?.data[key] ?? "");
	const holeT = hole?.t ?? now;
	const shellIn = seen(shell);
	const holeIn = seen(hole);
	const pressing = shellIn && !holeIn;
	// The needle runs as long as the Trace says the stamp took: a 900 ms Run turns it 0.9 of a turn, slowly.
	const counted = Math.min(now, holeT);
	const needleMs = Math.round(Math.max(250, counted * 1.4));
	const event = trace.events[step.at];
	const readout = `${vocabulary[event?.type ?? ""] ?? ""} · ${ms(now)} · stamp ${ms(counted)}`;

	return (
		<figure className="iso flex w-full max-w-[56rem] flex-col items-center gap-6">
			<style href="anatomy-iso" precedence="default">
				{k.ISO_CSS}
			</style>
			<div className="iso-plate w-full">
				<div aria-hidden="true" className="iso-plate-corners">
					<span className="iso-plate-corner" data-corner="fig">
						Fig 1
					</span>
					<span className="iso-plate-corner" data-corner="title">
						One sheet, one conveyor
					</span>
					<span className="iso-plate-corner" data-corner="hint">
						← → step the request
					</span>
					<span className="iso-plate-corner" data-corner="readout">
						{readout}
					</span>
				</div>
				<svg
					aria-label={`A print shop. A sheet printed at build leaves at ${ms(shell?.t ?? 0)}; the stamp inks the stock count for this request in ${ms(holeT)}, and it rides the same conveyor onto the same sheet. Now: ${readout}.`}
					className="iso-svg"
					role="img"
					viewBox={`0 0 ${W} ${H}`}
				>
					<g dangerouslySetInnerHTML={html(ART.bench + ART.press + ART.postBack)} />
					<g
						className={motion}
						style={{
							...glide(pressing ? 380 : 300),
							transform: along([0, 0, pressing ? BELT_Z + 0.8 - DIE_Z : 0]),
						}}
						dangerouslySetInnerHTML={html(ART.stamp)}
					/>
					<g dangerouslySetInnerHTML={html(ART.postFront + ART.head)} />
					<g transform={DIAL_AT}>
						<path
							className={`iso-line ${motion}`}
							d={`M0 1.6V${-(DIAL.r - 1.6)}`}
							data-tone="lit"
							style={{
								...glide(needleMs),
								transform: `rotate(${(counted / TURN_MS) * 360}deg)`,
								transformOrigin: "0 0",
							}}
						/>
					</g>
					<g dangerouslySetInnerHTML={html(ART.conveyor.back + ART.magazine)} />
					<g
						className={motion}
						style={{ ...glide(900), transform: along([shellIn ? SEAT - STACK : 0, 0, 0]) }}
					>
						<g dangerouslySetInnerHTML={html(ART.sheet.body)} />
						{/* The hole: a dotted fallback box until the stock count lands in it. */}
						<path className="iso-line" d={ART.sheet.slot} data-dotted="" data-tone="mid" />
					</g>
					{/* The slip comes off the press bed onto the belt, then rides to the sheet; in reverse it goes back the same way. */}
					<g
						className={motion}
						style={{
							...glide(500, holeIn ? 300 : 900),
							transform: along([0, holeIn ? -PY : 0, 0]),
						}}
					>
						<g
							className={motion}
							style={{
								...glide(900, holeIn ? 800 : 0),
								transform: along(holeIn ? SLOT_FROM : [0, 0, 0]),
							}}
						>
							<g dangerouslySetInnerHTML={html(ART.slip.body)} />
							<path
								className={`iso-line ${motion}`}
								d={ART.slip.ink}
								data-free=""
								data-tone="lit"
								style={{ ...glide(300, holeIn ? 0 : 1100), opacity: holeIn ? 1 : 0 }}
							/>
						</g>
					</g>
					<g
						dangerouslySetInnerHTML={html(
							ART.conveyor.front + ART.magazineFront + ART.stop + lamp(seen(done)),
						)}
					/>
				</svg>
			</div>
			{/* The sheet as the visitor sees it, Step by Step. */}
			<MiniPage
				fallback={text(shell, "fallback")}
				hole={holeIn}
				product={text(shell, "product")}
				shell={shellIn}
				stock={text(hole, "stock")}
			/>
			<figcaption className="iso-legend">
				<span className="iso-caption">
					The sheets on the left were printed at next build: that is the shell, and it leaves at{" "}
					{ms(shell?.t ?? 0)}. The stamp inks the stock count for this request, which takes{" "}
					{ms(holeT)}, then the slip rides the same conveyor onto the same sheet.
				</span>
			</figcaption>
		</figure>
	);
}
