"use client";

import type { TraceEvent, VisualizationProps } from "@workspace/trace";
import type { CSSProperties, ReactNode } from "react";
import * as k from "./iso/iso-kit";
import { MiniPage } from "./swimlane";

// World units: x along the shop, y toward the viewer, z up. Built once at module load.
const W = 600;
const H = 380;
const FLOOR = { x: -156, y: -78, w: 320, d: 118, r: 6 };
const WALL_H = 52;
const DOOR = { x: 40, from: -44 }; // partition at x 40..44; the doorway is everything in front of `from`
const COUNTER = { x: -52, y: 8, w: 104, d: 16, r: 1.5 };
const TOP_Z = 32; // counter top
const CARD = { x: -13, y: -5, w: 26, d: 10, r: 0.6 };
const BOX = { x: 2, y: -3.5, w: 9, d: 7, r: 0.4 }; // the stock box on the card, in card units
const NOTE = { x: -4, y: -3, w: 8, d: 6, r: 0.4 };
const DISPENSER = { x: -46, y: 11, w: 30, d: 10, r: 1 };
const MAT = { x: -2, y: 16 }; // where the card lands
const CLERK = { x: 0, y: -8 }; // the clerk's place behind the counter
const CUSTOMER = { x: -40, y: 33 }; // the visitor, on the mat in front of the counter
const AISLE = -34; // the walk to the stockroom runs along this line
const RACK = { x: 104, y: -42 }; // where the clerk counts the boxes
const TIMER = { x: 36, y: 16, r: 6, z: TOP_Z + 2.4 };
const TURN_MS = 1000; // one turn of the timer's needle

const P = k.fitProjection(
	[...k.boxCorners(FLOOR, -6, 0), [FLOOR.x, FLOOR.y, WALL_H], [FLOOR.x + FLOOR.w, FLOOR.y, WALL_H]],
	W,
	H,
	{ pad: 22, azimuth: 36 },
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

function floor() {
	const out = [`<path class="iso-halo" d="${k.haloOf(FLOOR, -6, 6, P)}"/>`];
	out.push(S(k.slabOf(FLOOR, -6, 6, P, 6, 1), { tone: "mid" }));
	const tiles = [];
	for (let x = FLOOR.x + 22; x < FLOOR.x + FLOOR.w; x += 22) {
		tiles.push(k.lineOnTop([x, FLOOR.y + 4], [x, FLOOR.y + FLOOR.d], 0, P));
	}
	for (let y = FLOOR.y + 26; y < FLOOR.y + FLOOR.d; y += 22) {
		tiles.push(k.lineOnTop([FLOOR.x + 4, y], [FLOOR.x + FLOOR.w, y], 0, P));
	}
	out.push(L(tiles.join(""), { tone: "faint" }));
	// The back and left walls, with a skirting board and a shelf of signage rails.
	out.push(box(FLOOR.x, FLOOR.y, FLOOR.w, 4, 0, WALL_H, "mid", 0.6));
	out.push(box(FLOOR.x, FLOOR.y + 4, 4, FLOOR.d - 4, 0, WALL_H, "mid", 0.6));
	out.push(
		L(k.lineOnTop([FLOOR.x + 4, FLOOR.y + 4], [FLOOR.x + FLOOR.w, FLOOR.y + 4], 4, P), {
			tone: "lo",
		}),
	);
	out.push(
		D(
			[-120, -60, 0, 60, 120].map((x) => at(x, FLOOR.y + 4, WALL_H - 6)),
			{ size: 0.5 },
		),
	);
	// A doormat where the visitor stands.
	const mat = { x: -58, y: 27, w: 36, d: 12, r: 2 };
	out.push(S(k.slabOf(mat, 0, 0.6, P, 3), { tone: "lo", crease: "none" }));
	out.push(L(k.planOutline(k.insetPlan(mat, 2.5), 0.6, P, 3), { tone: "faint" }));
	return out.join("");
}

function stockroom() {
	const out: string[] = [];
	// A four-post rack of three shelves, every shelf stacked with keyboard boxes: the stock.
	const rack = { x: 62, y: FLOOR.y + 6, w: 92, d: 14 };
	for (const x of [rack.x, rack.x + rack.w - 2.5]) {
		out.push(box(x, rack.y, 2.5, 2.5, 0, 50));
	}
	[2, 18, 34].forEach((z, shelf) => {
		out.push(S(k.slabOf({ ...rack, r: 0.6 }, z, 1.6, P, 3, 0.3), { tone: "mid" }));
		const widths =
			[
				[14, 14, 12, 16, 14],
				[16, 12, 14, 14],
				[12, 16, 14, 12, 14],
			][shelf] ?? [];
		let x = rack.x + 4;
		widths.forEach((w, i) => {
			const h = 9 + ((i + shelf) % 3) * 2;
			out.push(box(x, rack.y + 2, w - 1.5, rack.d - 4, z + 1.6, h, i % 2 ? "lo" : "mid"));
			out.push(
				L(
					k.lineOnTop(
						[x + 1.5, rack.y + rack.d / 2],
						[x + w - 3, rack.y + rack.d / 2],
						z + 1.6 + h,
						P,
					),
					{ tone: "faint" },
				),
			);
			x += w;
		});
	});
	for (const x of [rack.x, rack.x + rack.w - 2.5]) {
		out.push(box(x, rack.y + rack.d - 2.5, 2.5, 2.5, 0, 50));
	}
	// The partition with its doorway, and a lamp over the door.
	out.push(box(DOOR.x, FLOOR.y + 4, 4, DOOR.from - FLOOR.y - 4, 0, WALL_H, "mid", 0.6));
	out.push(box(DOOR.x - 1, DOOR.from, 6, 3, 0, WALL_H, "mid", 0.4));
	out.push(D([at(DOOR.x + 2, DOOR.from - 10, WALL_H)], { size: 0.6 }));
	return out.join("");
}

function display() {
	// The keyboard on show, with its price tag: the product, ready before anyone walks in.
	const plinth = { x: -142, y: -56, w: 44, d: 30, r: 2 };
	const out = [S(k.slabOf(plinth, 0, 16, P, 4, 0.8), { tone: "mid" })];
	out.push(L(k.sideSeam(plinth, 3, P), { tone: "faint" }));
	const board = { x: -136, y: -48, w: 32, d: 12, r: 1.2 };
	out.push(`<g class="shop-shell">`);
	out.push(S(k.slabOf(board, 16, 2.6, P, 3, 0.5), { tone: "hi" }));
	const keys = [];
	for (let row = 0; row < 4; row++)
		for (let col = 0; col < 12; col++)
			keys.push(at(board.x + 2.6 + col * 2.4, board.y + 2.2 + row * 2.5, 18.6));
	out.push(D(keys, { size: 0.45, tone: "lo" }));
	const tag = { x: -114, y: -34, w: 12, d: 6, r: 0.5 };
	out.push(S(k.slabOf(tag, 16, 0.6, P, 2), { tone: "hi", crease: "none" }));
	out.push(
		L(k.lineOnTop([tag.x + 2, tag.y + 3], [tag.x + 9, tag.y + 3], 16.6, P), {
			tone: "mid",
			free: true,
		}),
		"</g>",
	);
	return out.join("");
}

function clerk() {
	// A shop robot: a weighted base, a torso, a head with a visor, and a clipboard for the count.
	const { x, y } = CLERK;
	return [
		`<path class="iso-halo" d="${k.haloOf({ x: x - 6, y: y - 6, w: 12, d: 12, r: 6 }, 0, 0.1, P)}" style="filter:blur(3px)"/>`,
		S(k.cylinder(x, y, 6, 0, 3, P, 32, 0.6), { tone: "mid" }),
		S(k.cylinder(x, y, 2, 3, 8, P, 18), { tone: "mid", crease: "none" }),
		S(k.cylinder(x, y, 5, 11, 18, P, 32, 0.8), { tone: "hi" }),
		L(k.sideArc(x, y, 5, 20, P, 20), { tone: "faint" }),
		S(k.cylinder(x, y, 1.6, 29, 2, P, 14), { tone: "mid", crease: "none" }),
		S(k.cylinder(x, y, 4.2, 31, 8, P, 28, 1.2), { tone: "hi" }),
		L(k.sideArc(x, y, 4.2, 35.5, P, 16), { tone: "lit" }),
		S(k.slabOf({ x: x - 3, y: y + 5, w: 6, d: 1, r: 0.3 }, 16, 8, P, 2), { tone: "mid" }),
		D([at(x, y + 6, 24)], { size: 0.5 }),
	].join("");
}

function customer() {
	// The visitor: shoes, legs, a coat, arms at the sides and a head turned to the counter.
	const { x, y } = CUSTOMER;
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
	for (const dx of [-6.2, 6.2])
		out.push(S(k.cylinder(x + dx, y, 1.3, 19, 12, P, 12), { tone: "mid", crease: "none" }));
	out.push(S(k.cylinder(x, y, 1.4, 32, 1.6, P, 12), { tone: "mid", crease: "none" }));
	out.push(S(k.cylinder(x, y, 3.4, 33.6, 7, P, 28, 1.4), { tone: "hi" }));
	out.push(S(k.cylinder(x, y + 0.6, 3.6, 39.2, 2.2, P, 28, 1.1), { tone: "lo" }));
	return out.join("");
}

function counter() {
	const out = [S(k.slabOf(COUNTER, 0, TOP_Z - 2, P, 3, 0.6), { tone: "mid" })];
	out.push(L(k.sideSeam(COUNTER, 6, P), { tone: "faint" }));
	const face = COUNTER.y + COUNTER.d;
	for (const x of [-26, 0, 26])
		out.push(L(k.segment([x, face, 8], [x, face, TOP_Z - 4], P), { tone: "faint" }));
	out.push(S(k.slabOf(k.insetPlan(COUNTER, -1.5), TOP_Z - 2, 2, P, 3, 0.5), { tone: "mid" }));
	// The card dispenser: product cards printed at next build.
	out.push(S(k.slabOf(DISPENSER, TOP_Z, 3, P, 3, 0.4), { tone: "mid" }), `<g class="shop-shell">`);
	for (let i = 0; i < 5; i++) {
		out.push(
			S(k.slabOf(shift(CARD, DISPENSER.x + 15, DISPENSER.y + 5), TOP_Z + 3 + i * 0.6, 0.6, P, 2), {
				tone: i % 2 ? "mid" : "lo",
				crease: "none",
			}),
		);
	}
	out.push("</g>");
	// A felt mat for what the clerk hands over.
	out.push(
		S(k.slabOf({ x: MAT.x - 16, y: MAT.y - 7, w: 32, d: 14, r: 1.5 }, TOP_Z, 0.5, P, 3), {
			tone: "lo",
			crease: "none",
		}),
	);
	// The wait timer, and the "served" lamp's base.
	out.push(
		S(k.cylinder(TIMER.x, TIMER.y, TIMER.r + 1, TOP_Z, 2.4, P, 40, 0.4), {
			tone: "hi",
			crease: "lo",
		}),
	);
	out.push(L(k.ring(TIMER.x, TIMER.y, TIMER.r - 0.6, TIMER.z, P, 40), { tone: "lo" }));
	const ticks = k.radialTicks(TIMER.x, TIMER.y, TIMER.r - 0.6, 40, 5, TIMER.z, [0.8, 1.7], P);
	out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
	out.push(L(k.ring(TIMER.x, TIMER.y, 0.8, TIMER.z, P, 12), { tone: "mid" }));
	out.push(S(k.cylinder(47, 19, 2.6, TOP_Z, 1.4, P, 20), { tone: "mid" }));
	return out.join("");
}

function counterFront() {
	// The one engraved word: these cards were printed at build time.
	const face = DISPENSER.y + DISPENSER.d;
	return [
		k.faceTextSvg(k.sideMatrix([DISPENSER.x + 15, face], TOP_Z + 2.4, P, "left"), "BUILD", {
			size: 2,
			tone: "lo",
			anchor: "middle",
		}),
		D([at(DISPENSER.x + 3, face, TOP_Z + 1.5), at(DISPENSER.x + 27, face, TOP_Z + 1.5)], {
			size: 0.35,
		}),
	].join("");
}

const lamp = (on: boolean) =>
	S(k.cylinder(47, 19, 1.8, TOP_Z + 1.4, 2.4, P, 20, 0.5), { tone: on ? "hi" : "lo", lit: on });

function card() {
	const cx = DISPENSER.x + 15;
	const cy = DISPENSER.y + 5;
	const top = TOP_Z + 6.6;
	const out = [S(k.slabOf(shift(CARD, cx, cy), TOP_Z + 6, 0.6, P, 2), { tone: "hi" })];
	// Printed at build: the product name and price, as rule lines of text.
	out.push(L(k.lineOnTop([cx - 11, cy - 2], [cx, cy - 2], top, P), { tone: "mid", free: true }));
	out.push(
		L(k.lineOnTop([cx - 11, cy + 1], [cx - 4, cy + 1], top, P), { tone: "mid", free: true }),
	);
	return { body: out.join(""), box: k.planOutline(shift(BOX, cx, cy), top, P, 2) };
}

function note() {
	// Starts in the clerk's hand at the counter; lands in the card's box.
	const x = CLERK.x;
	const y = CLERK.y + 7;
	const z = TOP_Z + 7.2;
	const ink = [-1.5, 1.5]
		.map((dy) => k.lineOnTop([x - 2.5, y + dy], [x + 2.5 - Math.abs(dy), y + dy], z + 0.4, P))
		.join("");
	return { body: S(k.slabOf(shift(NOTE, x, y), z, 0.4, P, 2), { tone: "hi", lit: true }), ink };
}

const ART = {
	floor: floor(),
	stockroom: stockroom(),
	display: display(),
	clerk: clerk(),
	customer: customer(),
	counter: counter(),
	counterFront: counterFront(),
	card: card(),
	note: note(),
};
const TIMER_AT = k.topMatrix([TIMER.x, TIMER.y], TIMER.z + 0.2, P);
const CARD_TO: k.Point3 = [MAT.x - (DISPENSER.x + 15), MAT.y - (DISPENSER.y + 5), -5.5];
const NOTE_TO: k.Point3 = [MAT.x + BOX.x + BOX.w / 2 - CLERK.x, MAT.y - (CLERK.y + 7), -6.1];

const html = (markup: string) => ({ __html: markup });
// Where each speech bubble points, as a share of the figure.
const pin = (x: number, y: number, z: number): CSSProperties => {
	const [px, py] = k.iso([x, y, z], P);
	return { left: `${(px / W) * 100}%`, top: `${(py / H) * 100}%` };
};
const SAYS = { customer: pin(CUSTOMER.x, CUSTOMER.y, 46), clerk: pin(CLERK.x, CLERK.y, 46) };
// One colour per kind of content, shared with the page preview: teal shell, olive fallback, yellow hole.
const TINT_CSS = `
.iso{--shop-shell:#00696c;--shop-fallback:#7a785f;--shop-hole:var(--primary);--shop-hole-line:color-mix(in oklab,var(--primary) 55%,#000)}
.dark .iso{--shop-shell:#7dd5d7;--shop-fallback:#cbc998;--shop-hole-line:var(--primary)}
.shop-shell{--tint:var(--shop-shell);--tint-line:var(--shop-shell)}
.shop-hole{--tint:var(--shop-hole);--tint-line:var(--shop-hole-line)}
.shop-shell,.shop-hole{
  --anatomy-paper:color-mix(in oklab,var(--tint) 14%,var(--anatomy-card));--anatomy-face:var(--anatomy-paper);
  --anatomy-top:color-mix(in oklab,var(--tint) 30%,var(--anatomy-card));--anatomy-lit-top:var(--anatomy-top);
  --anatomy-shade-0:color-mix(in oklab,var(--tint) 46%,var(--anatomy-card));--anatomy-shade-1:color-mix(in oklab,var(--tint) 40%,var(--anatomy-card));
  --anatomy-shade-2:color-mix(in oklab,var(--tint) 34%,var(--anatomy-card));--anatomy-shade-3:color-mix(in oklab,var(--tint) 28%,var(--anatomy-card));
  --anatomy-lit-shade:var(--anatomy-shade-1);
  --anatomy-hi:var(--tint-line);--anatomy-mid:var(--tint-line);--anatomy-lo:color-mix(in oklab,var(--tint-line) 60%,var(--anatomy-card));--anatomy-lit:var(--tint-line)}
.shop-fallback{--anatomy-mid:var(--shop-fallback)}`;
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

/** A computer store: the product is on show from the start; a clerk walks to the stockroom to count, for this request. */
export default function Store({ trace, step, vocabulary }: VisualizationProps) {
	const find = (type: string) => trace.events.find((e) => e.type === type);
	const seen = (e?: TraceEvent) => Boolean(e) && trace.events.indexOf(e as TraceEvent) <= step.at;
	const text = (e: TraceEvent | undefined, key: string) => String(e?.data[key] ?? "");
	const shell = find("shell-received");
	const hole = find("hole-received");
	const now = trace.events[step.at]?.t ?? 0;
	const holeT = hole?.t ?? now;
	const shellIn = seen(shell);
	const holeIn = seen(hole);
	const away = shellIn && !holeIn; // the clerk is in the stockroom
	// The timer counts what the Trace says: a 900 ms Run turns it 0.9 of a turn, and the walk back takes as long.
	const counted = Math.min(now, holeT);
	const wait = Math.round(Math.max(300, counted * 1.4));
	const leg = Math.round(wait / 2);
	const type = trace.events[step.at]?.type;
	const product = text(shell, "product");
	const readout = `${vocabulary[trace.events[step.at]?.type ?? ""] ?? ""} · ${ms(now)} · waited ${ms(counted)}`;

	return (
		<figure className="iso flex w-full max-w-[56rem] flex-col items-center gap-6">
			<style href="anatomy-iso" precedence="default">
				{k.ISO_CSS + TINT_CSS}
			</style>
			<div className="iso-plate w-full">
				<div aria-hidden="true" className="iso-plate-corners">
					<span className="iso-plate-corner" data-corner="fig">
						Fig 1
					</span>
					<span className="iso-plate-corner" data-corner="title">
						One counter, one visit
					</span>
					<span className="iso-plate-corner" data-corner="hint">
						← → step the request
					</span>
					<span className="iso-plate-corner" data-corner="readout">
						{readout}
					</span>
				</div>
				<div className="relative">
					<svg
						aria-label={`A computer store. The product card, printed at build, is on the counter at ${ms(shell?.t ?? 0)}; the clerk walks to the stockroom to count for this request and comes back to the same counter at ${ms(holeT)}. Now: ${readout}.`}
						className="iso-svg"
						role="img"
						viewBox={`0 0 ${W} ${H}`}
					>
						<g dangerouslySetInnerHTML={html(ART.floor + ART.display + ART.stockroom)} />
						{/* The walk: back from the counter to the aisle, then along it to the rack. Home runs it in reverse. */}
						<g
							className={motion}
							style={{
								...glide(leg, away ? 0 : leg),
								transform: along([0, away ? AISLE - CLERK.y : 0, 0]),
							}}
						>
							<g
								className={motion}
								style={{
									...glide(leg, away ? leg : 0),
									transform: along(away ? [RACK.x - CLERK.x, RACK.y - AISLE, 0] : [0, 0, 0]),
								}}
							>
								<g dangerouslySetInnerHTML={html(ART.clerk)} />
							</g>
						</g>
						<g dangerouslySetInnerHTML={html(ART.counter)} />
						<g
							className={motion}
							style={{ ...glide(600), transform: along(shellIn ? CARD_TO : [0, 0, 0]) }}
						>
							<g className="shop-shell" dangerouslySetInnerHTML={html(ART.card.body)} />
							{/* The hole: a dotted fallback box until the stock count lands in it. */}
							<path
								className="iso-line shop-fallback"
								d={ART.card.box}
								data-dotted=""
								data-tone="mid"
							/>
						</g>
						{/* The count arrives with the clerk, at the same counter, onto the same card. */}
						<g
							className={motion}
							style={{
								...glide(400, holeIn ? wait : 0),
								opacity: holeIn ? 1 : 0,
								transform: along(holeIn ? NOTE_TO : [0, 0, 0]),
							}}
						>
							<g className="shop-hole" dangerouslySetInnerHTML={html(ART.note.body)} />
							<path className="iso-line shop-hole" d={ART.note.ink} data-free="" data-tone="lit" />
						</g>
						<g className="shop-hole" transform={TIMER_AT}>
							<path
								className={`iso-line ${motion}`}
								d={`M0 1.2V${-(TIMER.r - 1.4)}`}
								data-tone="lit"
								style={{
									...glide(wait),
									transform: `rotate(${(counted / TURN_MS) * 360}deg)`,
									transformOrigin: "0 0",
								}}
							/>
						</g>
						<g
							dangerouslySetInnerHTML={html(
								ART.counterFront + lamp(seen(find("response-end"))) + ART.customer,
							)}
						/>
					</svg>
					{/* Speech bubbles: HTML over the figure, so the words stay readable at any size. */}
					<Say at={SAYS.customer} on={type === "request-start"}>
						Is the <b className="text-[var(--shop-shell)]">{product.split(",")[0]}</b> still
						available?
					</Say>
					<Say at={SAYS.clerk} on={shellIn && !holeIn}>
						<b className="text-[var(--shop-shell)]">{product}</b> ·{" "}
						<span className="text-[var(--shop-fallback)]">{text(shell, "fallback")}</span>
					</Say>
					<Say at={SAYS.clerk} delay={wait} on={holeIn && type === "hole-received"}>
						<b className="rounded bg-primary/40 px-1">{text(hole, "stock")}</b>
					</Say>
					<Say at={SAYS.customer} on={type === "response-end"}>
						Great, thanks!
					</Say>
				</div>
			</div>
			{/* The page as the visitor sees it, Step by Step. */}
			<MiniPage
				fallback={text(shell, "fallback")}
				hole={holeIn}
				product={text(shell, "product")}
				shell={shellIn}
				stock={text(hole, "stock")}
			/>
			<figcaption className="iso-legend">
				<span className="iso-caption">
					The keyboard is on show and its card was printed at next build: that is the shell, on the
					counter at {ms(shell?.t ?? 0)}. The stock count is made for this request: the clerk walks
					to the stockroom, counts, and comes back to the same counter at {ms(holeT)}.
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
			aria-live="polite"
			className="-translate-x-1/2 -translate-y-full pointer-events-none absolute whitespace-nowrap rounded-lg border bg-card px-2 py-1 text-foreground text-xs shadow-md transition-opacity duration-300 motion-reduce:transition-none"
			style={{ ...at, opacity: on ? 1 : 0, transitionDelay: `${on ? delay : 0}ms` }}
		>
			{children}
		</p>
	);
}
