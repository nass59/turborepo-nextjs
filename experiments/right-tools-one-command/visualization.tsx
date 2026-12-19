"use client";

import type { VisualizationProps } from "@workspace/trace";
import type { CSSProperties } from "react";
import { SceneWithPanel } from "@workspace/design-system/components/behind-the-scene";
import { Key, Say } from "@workspace/design-system/components/scene-text";
import * as k from "@workspace/iso-kit";
import experiment from "./experiment";
import { type Line, ms, seconds, stepAt, story } from "./story";

// World units: x across the alley, y toward the viewer, z up. Built once at module load.
const W = 600;
const H = 360;
// The part of the W × H canvas the scene is drawn in: the frame crops to it so the scene fills the figure.
const VIEW = { x: 60, y: 0, w: 480, h: 360 };
const FLOOR = { x: -170, y: -80, w: 300, d: 140, r: 6 };
const WALL_H = 62;
const BACK = FLOOR.y + 4; // the front face of the back wall
// The wall of shoe cubbies behind the counter: the tool store. 4 columns, 3 rows of cells.
const CUBBY = { x: -164, y: BACK, w: 68, d: 9, h: 48, cols: 4, rows: 3 };
const CELL = { w: CUBBY.w / CUBBY.cols, h: 15 };
// The two cells that hold the locked pairs, by column, in the middle row.
const TOOL_CELLS = [1, 2];
const COUNTER = { x: -160, y: -34, w: 72, d: 12, r: 1 };
const COUNTER_H = 22;
const TICKET = { x: -146, y: -31, w: 20, d: 7, r: 0.4 };
const SCANNER = { x: -104, y: -32, w: 8, d: 7, r: 0.8 };
const RACK = { x: -76, y: -16, w: 12, d: 34, r: 1 };
// Two lanes, front to back: the approach, the foul line, the lane, then the pin deck at the back wall.
const LANE = { w: 28, back: BACK, foul: 26, front: 56, gutter: 4 };
const LANE_ONE = 6; // each lane's left edge
const LANE_TWO = 66;
const LANES = [LANE_ONE, LANE_TWO];
const RETURN = { x: 42, y: 28, w: 16, d: 22, r: 2 };
const SEATS = { x: 104, y: 22, w: 20, d: 26, r: 2 };
const SIGN = { x: -84, w: 78, z: 34, h: 16 };
const HOOD = { z: 20, h: 12 };
const SCREEN = { z: 36, h: 18, inset: 2 };
const PEOPLE = {
	clerk: { x: -124, y: -48 },
	counter: { x: -112, y: 0 },
	attendant: { x: -28, y: 12 },
	lane: { x: LANE_ONE + LANE.w / 2, y: 46 },
	next: { x: LANE_TWO + LANE.w / 2, y: 46 },
};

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
const slab = (plan: k.Plan, z: number, h: number, tone: k.Tone = "mid", bevel = 0.4) =>
	S(k.slabOf(plan, z, h, P, 3, bevel), { tone });
const html = (markup: string) => ({ __html: markup });
const halo = (x: number, y: number, w: number, d: number) =>
	`<path class="iso-halo" d="${k.haloOf({ x: x - w / 2, y: y - d / 2, w, d, r: d / 2 }, 0, 0.1, P)}" style="filter:blur(3px)"/>`;

function room() {
	const out = [`<path class="iso-halo" d="${k.haloOf(FLOOR, -6, 6, P)}"/>`];
	out.push(S(k.slabOf(FLOOR, -6, 6, P, 6, 1), { tone: "mid" }));
	// Carpet tiles on the shoe-counter side; the lanes have their own boards.
	const tiles = [];

	for (let x = FLOOR.x + 20; x < LANE_ONE - 10; x += 20) {
		tiles.push(k.lineOnTop([x, BACK], [x, FLOOR.y + FLOOR.d], 0, P));
	}

	for (let y = BACK + 20; y < FLOOR.y + FLOOR.d; y += 20) {
		tiles.push(k.lineOnTop([FLOOR.x + 4, y], [LANE_ONE - 10, y], 0, P));
	}

	out.push(L(tiles.join(""), { tone: "faint" }));
	out.push(slab({ x: FLOOR.x, y: FLOOR.y, w: FLOOR.w, d: 4, r: 0.8 }, 0, WALL_H, "mid", 0.6));
	out.push(slab({ x: FLOOR.x, y: BACK, w: 4, d: FLOOR.d - 4, r: 0.8 }, 0, WALL_H, "mid", 0.6));
	out.push(
		L(k.segment([FLOOR.x + 4, BACK, 6], [FLOOR.x + FLOOR.w, BACK, 6], P), { tone: "faint" }),
	);

	return out.join("");
}

/** The Experiment's title on a sign on the back wall, between the shoe counter and the lanes. */
function sign() {
	const plan = { x: SIGN.x, y: BACK, w: SIGN.w, d: 1.6, r: 0.4 };
	const out = [slab(plan, SIGN.z, SIGN.h, "mid", 0.3)];
	out.push(L(k.planOutline(k.insetPlan(plan, 0.3), SIGN.z + SIGN.h, P, 3), { tone: "faint" }));
	out.push(
		k.faceTextSvg(
			k.sideMatrix([SIGN.x + SIGN.w / 2, BACK + 1.6], SIGN.z + 6, P, "left"),
			experiment.title.toUpperCase(),
			{ size: 4.4, tone: "hi", anchor: "middle" },
		),
	);
	out.push(
		D(
			[SIGN.x + 3, SIGN.x + SIGN.w - 3].map((x) => at(x, BACK + 1.6, SIGN.z + SIGN.h / 2)),
			{ size: 0.5 },
		),
	);

	return out.join("");
}

/** The wall of cubbies: a back panel, shelves and dividers, with a number plate under each cell. */
function cubbies() {
	const { x, y, w, d, h, rows } = CUBBY;
	const out = [slab({ x, y, w, d: 1.6, r: 0.3 }, 0, h, "lo", 0.2)];

	for (let row = 0; row <= rows; row++) {
		out.push(slab({ x, y, w, d, r: 0.4 }, 2 + row * CELL.h, 1.4, "mid", 0.3));
	}

	out.push(slab({ x, y, w, d, r: 0.4 }, 0, 2, "mid", 0.2));

	return out.join("");
}

/** The two end panels, drawn after the shoes, and a lip along the front of every shelf. */
function dividers() {
	const { x, y, w, d, rows } = CUBBY;
	const out: string[] = [];

	for (const px of [x - 0.7, x + w - 0.7]) {
		out.push(slab({ x: px, y, w: 1.4, d, r: 0.3 }, 0, 3.4 + rows * CELL.h, "mid", 0.2));
	}

	for (let row = 0; row < rows; row++) {
		const z = 2 + row * CELL.h + 0.7;
		out.push(L(k.segment([x + 1, y + d, z], [x + w - 1, y + d, z], P), { tone: "faint" }));
	}

	return out.join("");
}

/** One pair of shoes on a cell's shelf: two soles with uppers, and a lace line across each. */
function pair(cx: number, y: number, z: number) {
	return [-3.4, 3.4]
		.map((dx) => {
			const sole = { x: cx + dx - 2.4, y: y - 7, w: 4.8, d: 8, r: 1.6 };

			return (
				slab(sole, z, 1, "mid", 0.2) +
				slab({ x: sole.x + 0.4, y: sole.y + 0.4, w: 4, d: 5, r: 1.4 }, z + 1, 2.4, "hi", 0.3) +
				L(k.lineOnTop([sole.x + 1, sole.y + 3], [sole.x + 3.8, sole.y + 3], z + 3.4, P), {
					tone: "mid",
				})
			);
		})
		.join("");
}

const cellCentre = (col: number) => CUBBY.x + col * CELL.w + CELL.w / 2;
const MIDDLE_ROW_Z = 2 + CELL.h + 1.4;

/** The locked pairs in their cells, with each tool's name and exact version on the plate below. */
function lockedPairs(tools: { name: string; version: string }[]) {
	return TOOL_CELLS.map((col, i) => {
		const t = tools[i];
		const plate = k.sideMatrix([cellCentre(col), CUBBY.y + CUBBY.d], MIDDLE_ROW_Z - 0.3, P, "left");

		return (
			pair(cellCentre(col), CUBBY.y + CUBBY.d - 1, MIDDLE_ROW_Z) +
			(t
				? k.faceTextSvg(plate, `${t.name} ${t.version}`, {
						size: 1.9,
						tone: "hi",
						anchor: "middle",
					})
				: "")
		);
	}).join("");
}

/** The shoe counter: a cabinet with an overhanging top, a scanner, and a sign on its front. */
function counter() {
	const out = [
		slab(COUNTER, 0, COUNTER_H - 2, "mid", 0.6),
		slab(k.insetPlan(COUNTER, -1.2), COUNTER_H - 2, 2, "mid", 0.4),
	];
	out.push(L(k.sideSeam(COUNTER, 6, P), { tone: "faint" }));
	out.push(
		k.faceTextSvg(
			k.sideMatrix([COUNTER.x + COUNTER.w / 2, COUNTER.y + COUNTER.d], 12, P, "left"),
			"SHOES",
			{ size: 4, tone: "lo", anchor: "middle" },
		),
	);
	out.push(slab(SCANNER, COUNTER_H, 3, "mid", 0.4));
	out.push(
		slab(
			{ x: SCANNER.x + 1.5, y: SCANNER.y + 1.5, w: 5, d: 4, r: 0.4 },
			COUNTER_H + 3,
			0.4,
			"lo",
			0,
		),
	);

	return out.join("");
}

/** The booking ticket on the counter: turbo.lock, with each pin's request, exact version and a barcode. */
function ticket(tools: { name: string; version: string; request: string; sha256: string }[]) {
	const z = COUNTER_H + 0.3;
	const out = [S(k.slabOf(TICKET, COUNTER_H, 0.3, P, 3), { tone: "hi", crease: "none" })];
	const text = (row: number, words: string, tone: k.Tone, size = 1.4) =>
		k.faceTextSvg(k.topMatrix([TICKET.x + 1.2, TICKET.y + 1.8 + row * 1.7], z, P), words, {
			size,
			tone,
		});
	out.push(text(0, "turbo.lock", "hi", 1.5));
	tools.forEach((t, i) => {
		out.push(text(i + 1, `${t.name} ${t.request.replace(/^pnpm@/, "")} → ${t.version}`, "mid"));
	});
	// The barcode: one bar per hex digit of the first tool's digest, thick for a high digit.
	const bars = [...(tools[0]?.sha256.slice(0, 16) ?? "")].map((c, i) => {
		const x = TICKET.x + 12 + i * 0.45;

		return (
			k.lineOnTop([x, TICKET.y + 4.2], [x, TICKET.y + 6.4], z, P) +
			(Number.parseInt(c, 16) > 7
				? k.lineOnTop([x + 0.15, TICKET.y + 4.2], [x + 0.15, TICKET.y + 6.4], z, P)
				: "")
		);
	});
	out.push(L(bars.join(""), { tone: "hi" }));

	return out.join("");
}

/** The ball rack between the counter and the lanes: a base with two rails. */
function rack() {
	const out = [slab(RACK, 0, 6, "mid", 0.5)];

	for (const dx of [2.5, RACK.w - 2.5]) {
		out.push(
			slab({ x: RACK.x + dx - 1, y: RACK.y + 1, w: 2, d: RACK.d - 2, r: 0.6 }, 6, 2.6, "mid", 0.3),
		);
	}

	return out.join("");
}

/** A ball on the rack or the lane: a disc facing the viewer, with three finger holes. */
function ball(x: number, y: number, z: number, r = 4.2) {
	const [cx, cy] = at(x, y, z + r);
	const scale = k.screenRise(1, P);

	return [
		`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(r * scale).toFixed(2)}" class="rt-ball"/>`,
		D(
			[
				[cx - 1.1 * scale, cy - 1.6 * scale],
				[cx + 0.6 * scale, cy - 1.9 * scale],
				[cx - 0.2 * scale, cy - 0.2 * scale],
			],
			{ size: 0.55 * scale, tone: "hi" },
		),
	].join("");
}

/** The balls the booking lists, on the rack: one per dependency pnpm installed (at most 6 fit). */
const RACK_BALLS = Array.from({ length: 6 }, (_, i) =>
	ball(RACK.x + RACK.w / 2, RACK.y + 5 + i * 5, 8.6, 3.6),
);

/** One lane, back to front: the pin deck, boards with arrows, gutters, the foul line and the approach dots. */
function lane(x: number, n: number) {
	const out: string[] = [];
	const { w, back, foul, front, gutter } = LANE;

	for (const gx of [x - gutter, x + w]) {
		out.push(
			S(k.slabOf({ x: gx, y: back, w: gutter, d: foul - back, r: 1.6 }, -0.6, 0.6, P, 3), {
				tone: "lo",
				crease: "none",
			}),
		);
	}

	out.push(slab({ x, y: back, w, d: front - back, r: 0.4 }, 0, 0.8, "mid", 0.2));
	const boards = [];

	for (let bx = x + 3.5; bx < x + w; bx += 3.5) {
		boards.push(k.lineOnTop([bx, back + 1], [bx, foul], 0.8, P));
	}

	out.push(L(boards.join(""), { tone: "faint" }));
	out.push(L(k.lineOnTop([x, foul], [x + w, foul], 0.8, P), { tone: "hi" }));
	// The aiming arrows, a third of the way down the lane.
	const arrows = [0.2, 0.35, 0.5, 0.65, 0.8].map((f) => {
		const ax = x + f * w;
		const ay = foul - 26 - Math.abs(f - 0.5) * 12;

		return k.pathOf([at(ax - 0.9, ay + 2, 0.8), at(ax, ay, 0.8), at(ax + 0.9, ay + 2, 0.8)]);
	});
	out.push(L(arrows.join(""), { tone: "mid" }));
	out.push(
		D(
			[0.25, 0.5, 0.75].flatMap((f) => [
				at(x + f * w, foul + 8, 0.8),
				at(x + f * w, foul + 18, 0.8),
			]),
			{ size: 0.5 },
		),
	);
	out.push(
		k.faceTextSvg(k.topMatrix([x + w / 2, front - 3], 0.8, P), `LANE ${n}`, {
			size: 2.6,
			tone: "lo",
			anchor: "middle",
		}),
	);

	return out.join("");
}

/** Ten pins in a triangle on a lane's pin deck, the head pin nearest the bowler. */
function pins(x: number) {
	const out: string[] = [];

	for (let row = 3; row >= 0; row--) {
		for (let j = 0; j <= row; j++) {
			const px = x + LANE.w / 2 + (j - row / 2) * 5;
			const py = BACK + 16 - row * 3.6;
			out.push(S(k.cylinder(px, py, 1.1, 0.8, 6.4, P, 12), { tone: "hi", crease: "none" }));
			out.push(L(k.sideArc(px, py, 1.1, 5.2, P, 10), { tone: "lo" }));
		}
	}

	return out.join("");
}

/** The hood over a lane's pins, with its screen above: what the lane shows the bowler. */
function hood(x: number) {
	const plan = { x: x - LANE.gutter, y: BACK, w: LANE.w + 2 * LANE.gutter, d: 8, r: 0.6 };

	return [
		slab(plan, HOOD.z, HOOD.h, "mid", 0.5),
		L(k.sideSeam(plan, HOOD.z + 3, P), { tone: "faint" }),
		slab(
			{ x: x + SCREEN.inset, y: BACK, w: LANE.w - 2 * SCREEN.inset, d: 1.4, r: 0.3 },
			SCREEN.z,
			SCREEN.h,
			"lo",
			0.2,
		),
	].join("");
}

/** Two lines on a lane's screen, in the plane of its face. */
const screenText = (x: number, lines: [string, string]) =>
	lines
		.map((text, i) =>
			k.faceTextSvg(
				k.sideMatrix([x + LANE.w / 2, BACK + 1.4], SCREEN.z + SCREEN.h - 6 - i * 6, P, "left"),
				text,
				{ size: i === 0 ? 4.4 : 3.2, tone: "hi", anchor: "middle" },
			),
		)
		.join("");

/** The ball return between the lanes, and a bench of seats on the right. */
function furniture() {
	return [
		slab(RETURN, 0, 7, "mid", 0.6),
		slab({ x: RETURN.x + 2, y: RETURN.y + 2, w: RETURN.w - 4, d: 8, r: 2 }, 7, 5, "mid", 0.6),
		L(k.sideSeam(RETURN, 3, P), { tone: "faint" }),
		slab(SEATS, 0, 8, "mid", 0.6),
		slab({ x: SEATS.x + SEATS.w - 4, y: SEATS.y, w: 4, d: SEATS.d, r: 1 }, 8, 12, "mid", 0.5),
		L(
			k.lineOnTop(
				[SEATS.x + 2, SEATS.y + SEATS.d / 2],
				[SEATS.x + SEATS.w - 5, SEATS.y + SEATS.d / 2],
				8,
				P,
			),
			{ tone: "faint" },
		),
	].join("");
}

/** A person's body without the shoes: legs, a shirt in their tone, arms and a head. */
function body(x: number, y: number, kit: k.Tone) {
	const out = [halo(x, y, 12, 8)];

	for (const dx of [-2.4, 2.4]) {
		out.push(S(k.cylinder(x + dx, y, 1.5, 1.8, 15, P, 14), { tone: "mid", crease: "none" }));
	}

	out.push(
		S(k.slabOf({ x: x - 5.2, y: y - 2.8, w: 10.4, d: 5.6, r: 2.6 }, 16.8, 13, P, 6, 0.8), {
			tone: kit,
		}),
	);

	for (const dx of [-6.2, 6.2]) {
		out.push(S(k.cylinder(x + dx, y, 1.3, 19, 10, P, 12), { tone: "mid", crease: "none" }));
	}

	out.push(S(k.cylinder(x, y, 1.4, 29.8, 1.6, P, 12), { tone: "mid", crease: "none" }));
	out.push(S(k.cylinder(x, y, 3.4, 31.4, 7, P, 28, 1.4), { tone: "hi" }));

	return out.join("");
}

/** A person's shoes: drawn on their own, so the tint can say whose they are. */
const shoes = (x: number, y: number) =>
	[-2.4, 2.4]
		.map((dx) => slab({ x: x + dx - 1.7, y: y - 3.4, w: 3.4, d: 5.4, r: 1.3 }, 0, 1.9, "hi", 0.3))
		.join("");

/** The lane attendant's arm, raised to stop the bowler. */
const STOP_ARM = S(k.cylinder(PEOPLE.attendant.x + 6.2, PEOPLE.attendant.y, 1.3, 29, 9, P, 12), {
	tone: "mid",
	crease: "none",
});

const ART = {
	room: room() + sign(),
	cubbies: cubbies(),
	dividers: dividers(),
	lanes: LANES.map((x, i) => lane(x, i + 1) + hood(x)).join(""),
	pins: LANES.map((x) => pins(x)),
	clerk: body(PEOPLE.clerk.x, PEOPLE.clerk.y, "lo"),
	counter: counter(),
	rack: rack(),
	furniture: furniture(),
	attendant:
		body(PEOPLE.attendant.x, PEOPLE.attendant.y, "lo") +
		shoes(PEOPLE.attendant.x, PEOPLE.attendant.y),
	bowler: {
		lane: body(PEOPLE.lane.x, PEOPLE.lane.y, "hi"),
		counter: body(PEOPLE.counter.x, PEOPLE.counter.y, "hi"),
	},
	feet: {
		lane: shoes(PEOPLE.lane.x, PEOPLE.lane.y),
		counter: shoes(PEOPLE.counter.x, PEOPLE.counter.y),
	},
	next: body(PEOPLE.next.x, PEOPLE.next.y, "mid"),
	nextFeet: shoes(PEOPLE.next.x, PEOPLE.next.y),
	strike: ball(LANE_ONE + LANE.w / 2, BACK + 22, 0.8),
};

// Where each speech bubble points, as a share of the figure.
const pin = (x: number, y: number, z: number): CSSProperties => {
	const [px, py] = k.iso([x, y, z], P);

	return { left: `${((px - VIEW.x) / VIEW.w) * 100}%`, top: `${((py - VIEW.y) / VIEW.h) * 100}%` };
};

const SAYS = {
	lane: pin(PEOPLE.lane.x, PEOPLE.lane.y, 42),
	counter: pin(PEOPLE.counter.x, PEOPLE.counter.y, 42),
	clerk: pin(PEOPLE.clerk.x, PEOPLE.clerk.y, 42),
	attendant: pin(PEOPLE.attendant.x, PEOPLE.attendant.y, 42),
};

// One colour per kind of content: the laptop's own tools, the tools turbo.lock pins, the dependencies.
const TINT_CSS = `
.iso{--rt-host:#b4432f;--rt-tools:var(--primary);--rt-tools-line:color-mix(in oklab,var(--primary) 55%,#000);--rt-deps:#00696c}
.dark .iso{--rt-host:#ff9b85;--rt-tools-line:var(--primary);--rt-deps:#7dd5d7}
.rt-host{--tint:var(--rt-host);--tint-line:var(--rt-host)}
.rt-tools{--tint:var(--rt-tools);--tint-line:var(--rt-tools-line)}
.rt-deps{--tint:var(--rt-deps);--tint-line:var(--rt-deps)}
.rt-host,.rt-tools,.rt-deps{
  --anatomy-paper:color-mix(in oklab,var(--tint) 14%,var(--anatomy-card));--anatomy-face:var(--anatomy-paper);
  --anatomy-top:color-mix(in oklab,var(--tint) 30%,var(--anatomy-card));--anatomy-lit-top:var(--anatomy-top);
  --anatomy-shade-0:color-mix(in oklab,var(--tint) 46%,var(--anatomy-card));--anatomy-shade-1:color-mix(in oklab,var(--tint) 40%,var(--anatomy-card));
  --anatomy-shade-2:color-mix(in oklab,var(--tint) 34%,var(--anatomy-card));--anatomy-shade-3:color-mix(in oklab,var(--tint) 28%,var(--anatomy-card));
  --anatomy-lit-shade:var(--anatomy-shade-1);
  --anatomy-hi:var(--tint-line);--anatomy-mid:var(--tint-line);--anatomy-lo:color-mix(in oklab,var(--tint-line) 60%,var(--anatomy-card));--anatomy-lit:var(--tint-line)}
.rt-ball{fill:color-mix(in oklab,var(--tint,var(--anatomy-mid)) 40%,var(--anatomy-card));stroke:var(--tint-line,var(--anatomy-mid));stroke-width:0.5}
.iso .iso-plate{padding:40px 8px 44px}`;

// Transitions, not keyframes: stepping quickly retargets the motion instead of queueing it.
// Important, so it beats the inline `transition` each moving part sets.
const motion = "motion-reduce:transition-none!";
const fade = (on: boolean, delay = 0): CSSProperties => ({
	opacity: on ? 1 : 0,
	transition: `opacity 300ms ease ${on ? delay : 0}ms`,
});

/** One piece of static art that fades in or out with the Step. */
function Shown({
	art,
	on,
	className = "",
	delay = 0,
}: {
	art: string;
	on: boolean;
	className?: string;
	delay?: number;
}) {
	return (
		<g
			className={`${motion} ${className}`}
			dangerouslySetInnerHTML={html(art)}
			style={fade(on, delay)}
		/>
	);
}

const tints = (
	<style href="anatomy-iso-bowling" precedence="default">
		{k.ISO_CSS + TINT_CSS}
	</style>
);

/**
 * A bowling alley. A bowler in street shoes (the laptop's own Node.js and pnpm) is stopped at the
 * lane, gets the exact pairs the booking ticket (turbo.lock) names from the shoe counter (turbo
 * setup), takes the balls the booking lists (the dependencies), and bowls on the pinned tools. The
 * next lane's bowler is served from the same wall of cubbies (the tool store).
 */
export default function Visualization(props: VisualizationProps) {
	const s = story(props);
	const { stage, host, tools, spot, shoes: worn, times, behind, readout } = s;
	const laneOne = laneOneScreen(s);
	const laneTwo: [string, string] = s.nextLane
		? ["LANE 2", `Ready in ${seconds(times.reuse)}`]
		: ["LANE 2", "open"];

	return (
		<figure className="iso flex w-full max-w-[80rem] flex-col items-center gap-4">
			{tints}
			<div className="iso-plate w-full">
				<div aria-hidden="true" className="iso-plate-corners">
					<span className="iso-plate-corner" data-corner="fig">
						Fig 1
					</span>
					<span className="iso-plate-corner" data-corner="title">
						A fresh clone meets turbo setup
					</span>
					<span className="iso-plate-corner" data-corner="hint">
						← → step the clone
					</span>
					<span className="iso-plate-corner" data-corner="readout">
						{readout}
					</span>
				</div>
				<SceneWithPanel rows={behind} stage={stage}>
					<div className="relative">
						<svg
							aria-label={describe(s)}
							className="iso-svg"
							role="img"
							viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
						>
							<g dangerouslySetInnerHTML={html(ART.room + ART.cubbies)} />
							<Shown art={lockedPairs(tools)} className="rt-tools" on={s.cubbiesFilled} />
							<g dangerouslySetInnerHTML={html(ART.dividers + ART.lanes)} />
							<g
								dangerouslySetInnerHTML={html(
									screenText(LANE_ONE, laneOne) + screenText(LANE_TWO, laneTwo),
								)}
							/>
							{/* A strike knocks every pin down: they fade, and the ball sits on the deck. */}
							<Shown art={ART.pins[0] ?? ""} on={!s.bowled} />
							<Shown art={ART.strike} className="rt-deps" on={s.bowled} />
							<g dangerouslySetInnerHTML={html((ART.pins[1] ?? "") + ART.clerk + ART.counter)} />
							<Shown art={ticket(tools)} className="rt-tools" on={s.ticketShown} />
							<g dangerouslySetInnerHTML={html(ART.rack)} />
							<Shown
								art={RACK_BALLS.slice(0, s.balls).join("")}
								className="rt-deps"
								on={s.balls > 0}
							/>
							<Shown art={ART.bowler.counter} on={spot === "counter"} />
							<Shown art={ART.feet.counter} className={`rt-${worn}`} on={spot === "counter"} />
							<g dangerouslySetInnerHTML={html(ART.furniture + ART.attendant)} />
							<Shown art={STOP_ARM} on={s.stopped} />
							<Shown art={ART.bowler.lane} on={spot === "lane"} />
							<Shown art={ART.feet.lane} className={`rt-${worn}`} on={spot === "lane"} />
							<Shown art={ART.next} on={s.nextLane} />
							<Shown art={ART.nextFeet} className="rt-tools" on={s.nextLane} />
						</svg>
						{/* Speech bubbles: HTML over the figure, so the words stay readable at any size. */}
						<Say at={SAYS.lane} on={stage === stepAt("fresh-clone")}>
							My own shoes will do. Let's bowl!
						</Say>
						<Say at={SAYS.attendant} on={stage === stepAt("stopped")}>
							No street shoes on the lanes!
						</Say>
						<Say at={SAYS.clerk} on={stage === stepAt("lock")}>
							Your ticket names each exact pair.
						</Say>
						<Say at={SAYS.clerk} on={stage === stepAt("tools")}>
							Scanned. Every barcode matches the ticket.
						</Say>
						<Say at={SAYS.counter} on={stage === stepAt("deps")}>
							And the balls on my booking.
						</Say>
						<Say at={SAYS.lane} on={stage === stepAt("build")}>
							Strike, in the right shoes!
						</Say>
						<Say at={SAYS.clerk} on={stage === stepAt("shared")}>
							Same sizes? They're already on the wall.
						</Say>
					</div>
				</SceneWithPanel>
			</div>
			<Terminal lines={s.screen} />
			<figcaption className="iso-legend">
				<span className="iso-keys">
					<Key color="var(--rt-host)">
						Street shoes: the laptop's own node {host.node} and pnpm {host.pnpm}
					</Key>
					<Key color="var(--rt-tools)">
						House shoes: the tools <code>turbo.lock</code> pins
						{s.setUp ? `, set up in ${seconds(times.ready)}` : ""}
					</Key>
					<Key color="var(--rt-deps)">
						Balls: the dependencies in <code>pnpm-lock.yaml</code>
						{s.setUp ? `, installed in ${ms(times.deps)}` : ""}
					</Key>
				</span>
				<span className="iso-caption">
					The terminal shows what each command printed. Lane 2 is a second clone that shares the
					same tool store.
				</span>
			</figcaption>
		</figure>
	);
}

const LINE_CLASS: Record<Line["kind"], string> = {
	command: "text-foreground",
	error: "text-[var(--rt-host)]",
	tools: "text-[var(--rt-tools-line)]",
	deps: "text-[var(--rt-deps)]",
	out: "text-muted-foreground",
	ok: "font-bold text-foreground",
};

/**
 * The figure's description: the story so far, never past the current Step, so a screen reader
 * doesn't hear the ending first.
 */
function describe(s: ReturnType<typeof story>): string {
	const { host, tools, times, stage, readout } = s;
	const [node, pnpm] = tools;
	const so = [
		`A bowling alley. A bowler wears street shoes, the laptop's own node ${host.node} and pnpm ${host.pnpm}.`,
		`The lane attendant stops them at lane 1 in ${ms(times.stop)}.`,
		`At the shoe counter, the booking ticket, turbo.lock, names node ${node?.version ?? ""} and pnpm ${pnpm?.version ?? ""}.`,
		"The clerk scans each pair and fills two cubbies, the tool store; the bowler wears house shoes.",
		`The bowler takes the balls the booking lists; turbo setup is ready in ${seconds(times.ready)}.`,
		`Back on lane 1, the build bowls a strike in ${ms(times.build)}.`,
		`A second clone on lane 2 reuses the same cubbies, ready in ${seconds(times.reuse)}.`,
	];

	return `${so.slice(0, stage + 1).join(" ")} Now: ${readout}.`;
}

/** What lane 1's screen says: stop, strike, or waiting for its bowler. */
function laneOneScreen({
	stopped,
	bowled,
	builtWith,
	stage,
}: ReturnType<typeof story>): [string, string] {
	if (stopped) {
		return ["STOP", "run turbo setup"];
	}

	if (bowled) {
		return ["STRIKE", `node ${builtWith}`];
	}

	return ["LANE 1", stage === stepAt("fresh-clone") ? "ready to bowl" : "waiting"];
}

/** The real terminal output of the Step's command. */
function Terminal({ lines }: { lines: Line[] }) {
	return (
		<div className="w-full overflow-hidden rounded-xl border bg-card text-left font-mono text-xs shadow-sm">
			<pre className="overflow-x-auto whitespace-pre-wrap break-all px-3 py-2 leading-5">
				{lines.map((line, i) => (
					<div className={LINE_CLASS[line.kind]} key={`${i}-${line.text}`}>
						{line.text}
					</div>
				))}
			</pre>
		</div>
	);
}
