"use client";

import type { VisualizationProps } from "@workspace/trace";
import { type CSSProperties, type ReactNode, useState } from "react";
import { SceneWithPanel } from "@workspace/design-system/components/behind-the-scene";
import { Key } from "@workspace/design-system/components/scene-text";
import * as k from "@workspace/iso-kit";
import experiment from "./experiment";
import { ms, stepAt, story, TURN_MS, WALK } from "./story";
import Swimlane from "./swimlane";

// World units: x along the shop, y toward the viewer, z up. Built once at module load.
const W = 600;
const H = 330;
// The part of the W × H canvas the scene is drawn in: the frame crops to it so the scene fills the figure.
const VIEW = { x: 78, y: 0, w: 445, h: 330 };
const FLOOR = { x: -156, y: -78, w: 320, d: 118, r: 6 };
const WALL_H = 52;
const DOOR = { x: 40, from: -44 }; // partition at x 40..44; the doorway is everything in front of `from`
const COUNTER = { x: -52, y: 8, w: 104, d: 16, r: 1.5 };
const TOP_Z = 32; // counter top
const CLERK = { x: 0, y: -8 }; // the clerk's place behind the counter
const CUSTOMER = { x: -40, y: 33 }; // the visitor, on the mat in front of the counter
const BROWSE = { x: -120, y: -16 }; // in front of the keyboard on show, just under the poster
// The page, as a poster on the left wall: 74 wide, 30 tall, its top-left corner here. Local units are world units.
const POSTER = { x: FLOOR.x + 4, y: 8, z: 50, w: 74, h: 30 };
const AISLE = -34; // the walk to the stockroom runs along this line
const RACK = { x: 104, y: -42 }; // where the clerk counts the boxes
const TIMER = { x: 36, y: 16, r: 6, z: TOP_Z + 2.4 };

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
	// The shop's sign on the back wall: the Experiment's title, as the store's name.
	const sign = { x: -84, y: FLOOR.y + 4, w: 84, d: 1.4, r: 0.4 };
	out.push(S(k.slabOf(sign, 37, 11, P, 3, 0.3), { tone: "mid" }));
	out.push(
		k.faceTextSvg(
			k.sideMatrix([sign.x + sign.w / 2, sign.y + sign.d], 40.6, P, "left"),
			experiment.title.toUpperCase(),
			{ size: 5, tone: "lo", anchor: "middle" },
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
	// The one engraved word: the product on show was made at build time.
	const face = plinth.y + plinth.d;
	out.push(
		k.faceTextSvg(k.sideMatrix([plinth.x + 33, face], 10, P, "left"), "BUILD", {
			size: 3.2,
			tone: "lo",
			anchor: "middle",
		}),
	);
	out.push(D([at(plinth.x + 26, face, 8.8), at(plinth.x + 40, face, 8.8)], { size: 0.4 }));
	out.push(`<g class="shop-shell">`);
	const board = { x: -136, y: -48, w: 32, d: 12, r: 1.2 };
	out.push(S(k.slabOf(board, 16, 2.6, P, 3, 0.5), { tone: "hi" }));
	const keys = [];

	for (let row = 0; row < 4; row++) {
		for (let col = 0; col < 12; col++) {
			keys.push(at(board.x + 2.6 + col * 2.4, board.y + 2.2 + row * 2.5, 18.6));
		}
	}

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
	// A shop robot: a weighted base, a torso, a head with a visor, and a clipboard.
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

function carried() {
	// One keyboard box from the rack, held up in front of the clerk: the stock, fetched for this request.
	const plan = { x: CLERK.x - 8, y: CLERK.y + 7, w: 16, d: 6, r: 0.8 };

	return `<g class="shop-hole">${S(k.slabOf(plan, 30, 6, P, 3, 0.5), { tone: "hi" })}${L(k.lineOnTop([plan.x + 2, plan.y + 3], [plan.x + 14, plan.y + 3], 36, P), { tone: "mid" })}</g>`;
}

function customer() {
	// The visitor: shoes, legs, a coat, arms at the sides and a head.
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

	for (const dx of [-6.2, 6.2]) {
		out.push(S(k.cylinder(x + dx, y, 1.3, 19, 12, P, 12), { tone: "mid", crease: "none" }));
	}

	out.push(S(k.cylinder(x, y, 1.4, 32, 1.6, P, 12), { tone: "mid", crease: "none" }));
	out.push(S(k.cylinder(x, y, 3.4, 33.6, 7, P, 28, 1.4), { tone: "hi" }));
	out.push(S(k.cylinder(x, y + 0.6, 3.6, 39.2, 2.2, P, 28, 1.1), { tone: "lo" }));

	return out.join("");
}

function counter() {
	const out = [S(k.slabOf(COUNTER, 0, TOP_Z - 2, P, 3, 0.6), { tone: "mid" })];
	out.push(L(k.sideSeam(COUNTER, 6, P), { tone: "faint" }));
	const face = COUNTER.y + COUNTER.d;

	for (const x of [-26, 0, 26]) {
		out.push(L(k.segment([x, face, 8], [x, face, TOP_Z - 4], P), { tone: "faint" }));
	}

	out.push(S(k.slabOf(k.insetPlan(COUNTER, -1.5), TOP_Z - 2, 2, P, 3, 0.5), { tone: "mid" }));
	// A till at the left end: drawer, body, a tilted screen on a neck.
	out.push(
		S(k.slabOf({ x: -46, y: 10, w: 18, d: 12, r: 1 }, TOP_Z, 3, P, 3, 0.4), { tone: "mid" }),
	);
	out.push(
		S(k.slabOf({ x: -44, y: 12, w: 14, d: 8, r: 1 }, TOP_Z + 3, 5, P, 3, 0.4), { tone: "mid" }),
	);
	out.push(D(k.dotGrid(-42, 14.5, 4, 2, 2.6, TOP_Z + 8, P), { size: 0.45, tone: "lo" }));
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

const lamp = (on: boolean) =>
	S(k.cylinder(47, 19, 1.8, TOP_Z + 1.4, 2.4, P, 20, 0.5), { tone: on ? "hi" : "lo", lit: on });

const ART = {
	floor: floor(),
	stockroom: stockroom(),
	display: display(),
	clerk: clerk(),
	carried: carried(),
	customer: customer(),
	counter: counter(),
};
const POSTER_AT = k.sideMatrix([POSTER.x + 1.2, POSTER.y], POSTER.z, P, "right");
const POSTER_FRAME = S(
	k.slabOf(
		{ x: POSTER.x, y: POSTER.y - POSTER.w - 1, w: 1.2, d: POSTER.w + 2, r: 0.4 },
		POSTER.z - POSTER.h - 1,
		POSTER.h + 2,
		P,
		2,
	),
	{ tone: "mid" },
);
const TIMER_AT = k.topMatrix([TIMER.x, TIMER.y], TIMER.z + 0.2, P);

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
	customer: pin(CUSTOMER.x, CUSTOMER.y, 46),
	clerk: pin(CLERK.x, CLERK.y, 46),
	rack: pin(RACK.x, RACK.y, 46),
};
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
.iso .iso-plate{padding:40px 8px 44px}
@keyframes shop-say{0%{opacity:0}12%,75%{opacity:1}100%{opacity:0}}`;

const ease = "cubic-bezier(0.77, 0, 0.175, 1)";
// Transitions, not keyframes: stepping quickly retargets the motion instead of queueing it.
// Important, so it beats the inline `transition` each moving part sets.
const motion = "motion-reduce:transition-none!";
const glide = (duration: number, delay = 0): CSSProperties => ({
	transition: `transform ${duration}ms ${ease} ${delay}ms, opacity 300ms ease ${delay}ms`,
});

/** An L-shaped walk: `first` then `second` going out, the reverse coming home. */
function Walk({
	out,
	first,
	second,
	leg,
	delay = 0,
	children,
}: {
	out: boolean;
	first: k.Point3;
	second: k.Point3;
	leg: number;
	delay?: number;
	children: ReactNode;
}) {
	const none: k.Point3 = [0, 0, 0];

	return (
		<g
			className={motion}
			style={{ ...glide(leg, out ? delay : delay + leg), transform: along(out ? first : none) }}
		>
			<g
				className={motion}
				style={{ ...glide(leg, out ? delay + leg : delay), transform: along(out ? second : none) }}
			>
				{children}
			</g>
		</g>
	);
}

const tints = (
	<style href="anatomy-iso" precedence="default">
		{k.ISO_CSS + TINT_CSS}
	</style>
);

/**
 * Two views of the same Step and Trace, one at a time (#260): the Analogy (the store) and the Technical
 * view (a swimlane of the real request). The Analogy draws first, so the page prerenders it.
 */
// ponytail: the switch lives here while one Experiment has a Technical view; move it to the design
// system when a second one does.
export default function Visualization(props: VisualizationProps) {
	const [view, setView] = useState<"analogy" | "technical">("analogy");
	const tab = (id: typeof view, label: string) => (
		<button
			aria-pressed={view === id}
			className="rounded-full px-3 py-1 font-medium text-xs transition-colors aria-pressed:bg-foreground aria-pressed:text-background"
			onClick={() => setView(id)}
			type="button"
		>
			{label}
		</button>
	);

	return (
		<div className="iso flex w-full flex-col items-center gap-4">
			{tints}
			<div aria-label="View" className="flex gap-1 rounded-full border p-1" role="group">
				{tab("analogy", "Analogy")}
				{tab("technical", "Technical")}
			</div>
			{view === "analogy" ? <Store {...props} /> : <Swimlane {...props} />}
		</div>
	);
}

/**
 * A computer store. The visitor asks for the keyboard; the one on show, with its price, is there from the start (the shell).
 * The clerk says to wait (the fallback), walks to the stockroom and comes back with the count, to the same counter (the hole).
 */
function Store(props: VisualizationProps) {
	const {
		stage,
		shellIn,
		holeIn,
		browsing,
		done,
		name,
		price,
		fallback,
		stock,
		inStock,
		away,
		counted,
		wait,
		back,
		readout,
		shellT,
		holeT,
		behind,
	} = story(props);

	return (
		<figure className="iso flex w-full max-w-[80rem] flex-col items-center gap-6">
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
				<SceneWithPanel rows={behind} stage={stage}>
					<div className="relative">
						<svg
							aria-label={`A computer store. A visitor asks for the keyboard; the one on show, with its price, is there from the start (${ms(shellT)}). The clerk says to wait, walks to the stockroom for this request and comes back to the same counter at ${ms(holeT)}. Now: ${readout}.`}
							className="iso-svg"
							role="img"
							viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
						>
							<g dangerouslySetInnerHTML={html(ART.floor + POSTER_FRAME)} />
							<Poster
								fallback={fallback}
								hole={holeIn}
								holeDelay={wait}
								name={name}
								price={price}
								shell={shellIn}
								stock={stock}
							/>
							<g dangerouslySetInnerHTML={html(ART.display + ART.stockroom)} />
							<Walk
								first={[0, AISLE - CLERK.y, 0]}
								leg={away ? WALK : back}
								out={away}
								second={[RACK.x - CLERK.x, RACK.y - AISLE, 0]}
							>
								<g dangerouslySetInnerHTML={html(ART.clerk)} />
								<g
									className={motion}
									style={{ ...glide(300), opacity: holeIn && inStock ? 1 : 0 }}
									dangerouslySetInnerHTML={html(ART.carried)}
								/>
							</Walk>
							<g dangerouslySetInnerHTML={html(ART.counter)} />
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
							<g dangerouslySetInnerHTML={html(lamp(done))} />
							<Walk
								first={[BROWSE.x - CUSTOMER.x, 0, 0]}
								leg={browsing ? WALK : back}
								out={browsing}
								second={[0, BROWSE.y - CUSTOMER.y, 0]}
							>
								<g dangerouslySetInnerHTML={html(ART.customer)} />
							</Walk>
						</svg>
						{/* Speech bubbles: HTML over the figure, so the words stay readable at any size. */}
						<Say at={SAYS.customer} on={stage === stepAt("request")}>
							Do you still have this one in stock?
						</Say>
						{/* "One moment" is said at the counter just before leaving: it fades as the clerk walks off. */}
						{away ? (
							<Say at={SAYS.clerk} brief on>
								One moment, I'll check.
							</Say>
						) : null}
						<Say at={SAYS.rack} delay={WALK * 2} on={away}>
							<span className="text-[var(--shop-fallback)]">{fallback}</span>
						</Say>
						<Say at={SAYS.clerk} delay={wait} on={holeIn && stage === stepAt("hole")}>
							<b className="rounded bg-primary/40 px-1">
								{inStock ? `Here's one: ${stock}` : `Sorry, ${stock}`}
							</b>
						</Say>
						<Say at={SAYS.customer} on={stage === stepAt("response")}>
							{inStock ? "Great, I'll take it!" : "Oh well, thanks!"}
						</Say>
					</div>
				</SceneWithPanel>
			</div>
			<figcaption className="iso-legend">
				<span className="iso-keys">
					<Key color="var(--shop-shell)">
						Shell: the keyboard and its price, made at build time, there at {ms(shellT)}
					</Key>
					<Key color="var(--shop-fallback)">
						Fallback: shown while the clerk is away, there at {ms(shellT)}
					</Key>
					<Key color="var(--shop-hole)">
						Hole: the stock count, made for this request, there at {ms(holeT)}
					</Key>
				</span>
				<span className="iso-caption">
					The poster is the page the visitor sees, painted in the same colours.
				</span>
			</figcaption>
		</figure>
	);
}

function Say({
	at,
	on,
	delay = 0,
	brief = false,
	children,
}: {
	at: CSSProperties;
	on: boolean;
	delay?: number;
	brief?: boolean;
	children: ReactNode;
}) {
	const fade = { opacity: on ? 1 : 0, transitionDelay: `${on ? delay : 0}ms` };

	return (
		<p
			aria-hidden={!on}
			className={`-translate-x-1/2 -translate-y-full pointer-events-none absolute whitespace-nowrap rounded-lg border bg-card px-2 py-1 text-foreground text-xs shadow-md transition-opacity duration-300 motion-reduce:transition-none ${brief ? "animate-[shop-say_1.6s_ease_forwards] motion-reduce:hidden" : ""}`}
			style={{
				...at,
				...(brief ? {} : fade),
			}}
		>
			{children}
		</p>
	);
}

/** The page the visitor sees, as a shop ad on the wall: drawn in the wall's plane, it changes with the Trace. */
function Poster(props: {
	shell: boolean;
	hole: boolean;
	holeDelay: number;
	name: string;
	price: string;
	fallback: string;
	stock: string;
}) {
	const fade = (on: boolean, delay = 0): CSSProperties => ({
		opacity: on ? 1 : 0,
		transition: `opacity 300ms ease ${on ? delay : 0}ms`,
	});
	const line = { vectorEffect: "non-scaling-stroke" } as const;
	const { name, price } = props;
	const keys = [];

	for (let row = 0; row < 3; row++) {
		for (let col = 0; col < 11; col++) {
			keys.push([6.5 + col * 2.8, 19.5 + row * 2.2]);
		}
	}

	// The stock sticker, tilted like one slapped on by hand.
	const sticker = "rotate(-5 57 24)";

	return (
		<g className="font-sans" transform={POSTER_AT}>
			<rect
				fill="var(--anatomy-card)"
				height={POSTER.h}
				rx="1.5"
				stroke="var(--anatomy-mid)"
				strokeWidth="0.6"
				style={line}
				width={POSTER.w}
			/>
			{/* The ad itself was printed at build: it hangs there from the start. Only the stock sticker changes. */}
			<g>
				<rect
					fill="var(--shop-shell)"
					fillOpacity="0.12"
					height={POSTER.h - 3}
					rx="1.2"
					width={POSTER.w - 3}
					x="1.5"
					y="1.5"
				/>
				<text fill="var(--shop-shell)" fontSize="4.4" fontWeight="800" x="4" y="8">
					{name}
				</text>
				<text fill="var(--anatomy-muted)" fontSize="2.8" fontStyle="italic" x="4" y="13">
					Clicky. Tactile. Yours.
				</text>
				{/* The keyboard, drawn flat. */}
				<rect
					fill="var(--anatomy-card)"
					height="9.6"
					rx="1"
					stroke="var(--shop-shell)"
					strokeWidth="0.6"
					style={line}
					width="34"
					x="4"
					y="17"
				/>
				{keys.map(([cx, cy]) => (
					<rect
						fill="var(--shop-shell)"
						fillOpacity="0.6"
						height="1.4"
						key={`${cx}-${cy}`}
						rx="0.3"
						width="1.9"
						x={(cx ?? 0) - 0.95}
						y={(cy ?? 0) - 0.7}
					/>
				))}
				{/* The price sticker. */}
				<circle cx="63" cy="11.5" fill="var(--shop-shell)" r="6.2" />
				<text
					fill="var(--anatomy-card)"
					fontSize="4.2"
					fontWeight="800"
					textAnchor="middle"
					x="63"
					y="13"
				>
					{price}
				</text>
			</g>
			<g className={motion} style={fade(props.shell && !props.hole)} transform={sticker}>
				<rect
					fill="var(--anatomy-card)"
					height="6.4"
					rx="1.2"
					stroke="var(--shop-fallback)"
					strokeDasharray="1.2 1.2"
					strokeWidth="0.8"
					style={line}
					width="29"
					x="42.5"
					y="20.8"
				/>
				<text fill="var(--shop-fallback)" fontSize="3.4" textAnchor="middle" x="57" y="25.2">
					{props.fallback}
				</text>
			</g>
			{/* The stock sticker changes when the clerk is back at the counter, with the count. */}
			<g className={motion} style={fade(props.hole, props.holeDelay)} transform={sticker}>
				<rect fill="var(--shop-hole)" height="6.4" rx="1.2" width="29" x="42.5" y="20.8" />
				<text fill="#1a1a1a" fontSize="3.6" fontWeight="800" textAnchor="middle" x="57" y="25.3">
					{props.stock}
				</text>
			</g>
		</g>
	);
}
