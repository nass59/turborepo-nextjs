"use client";

import type { VisualizationProps } from "@workspace/trace";
import type { CSSProperties, ReactNode } from "react";
import { SceneWithPanel } from "@workspace/design-system/components/behind-the-scene";
import { Key, Say } from "@workspace/design-system/components/scene-text";
import { ViewSwitch } from "@workspace/design-system/components/view-switch";
import * as k from "@workspace/iso-kit";
import experiment from "./experiment";
import { ms, stepAt, story, WALK } from "./story";
import Swimlane from "./swimlane";

// World units: x along the corridor, y toward the viewer, z up. Built once at module load.
const W = 600;
const H = 330;
// The part of the W × H canvas the scene is drawn in: the frame crops to it so the scene fills the figure.
const VIEW = { x: 78, y: 0, w: 445, h: 330 };
const FLOOR = { x: -156, y: -78, w: 320, d: 118, r: 6 };
const WALL_H = 52;
const WALL_Y = FLOOR.y + 4; // the front face of the back wall
// The noticeboard on the back wall: its top-left corner, in world units. Local units are world units.
const BOARD = { x: -146, z: 49, w: 122, h: 38 };
const BOARD_Y = WALL_Y + 1.6; // the cork's face, in front of its frame
const SHEET = { w: 55, h: 34, chess: 4, drama: 63 }; // each sheet's left edge on the board
const DESK = { x: -38, y: 8, w: 76, d: 16, r: 1.5 };
const DESK_Z = 30; // desk top
const SECRETARY = { x: 0, y: -8 }; // behind the desk
const CABINET = { x: -14, y: WALL_Y, w: 28, d: 14 }; // the register cabinet, against the back wall
const TRIP_Y = CABINET.y + CABINET.d + 6 - SECRETARY.y; // the secretary's walk to the cabinet, along y
const STUDENT = { x: -20, y: 33 }; // the student, in front of the desk
const READ = { x: -122, y: 12 }; // in front of the noticeboard, clear of its sheets
const LOCKERS = { x: 52, n: 8, w: 12, d: 12, h: 38 };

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

function corridor() {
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
	// The back and left walls, with a skirting board.
	out.push(box(FLOOR.x, FLOOR.y, FLOOR.w, 4, 0, WALL_H, "mid", 0.6));
	out.push(box(FLOOR.x, FLOOR.y + 4, 4, FLOOR.d - 4, 0, WALL_H, "mid", 0.6));
	out.push(
		L(k.lineOnTop([FLOOR.x + 4, WALL_Y], [FLOOR.x + FLOOR.w, WALL_Y], 4, P), { tone: "lo" }),
	);

	// A bench along the left wall, on two legs.
	for (const y of [-30, 4]) {
		out.push(box(FLOOR.x + 6, y, 10, 3, 0, 10, "lo"));
	}

	out.push(box(FLOOR.x + 5, -34, 12, 44, 10, 2.4, "mid", 0.5));
	// Coat hooks on the left wall, above the bench.
	out.push(box(FLOOR.x + 4, -36, 1.4, 48, 34, 3, "mid", 0.3));
	out.push(
		D(
			[-30, -18, -6, 6].map((y) => at(FLOOR.x + 5.4, y, 35.5)),
			{ size: 0.6 },
		),
	);

	return out.join("");
}

function noticeboard() {
	// The cork board's wooden frame, screwed to the back wall at its corners.
	const frame = { x: BOARD.x - 2, y: WALL_Y, w: BOARD.w + 4, d: 1.6, r: 0.4 };
	const out = [S(k.slabOf(frame, BOARD.z - BOARD.h - 2, BOARD.h + 4, P, 3, 0.4), { tone: "mid" })];
	const left = frame.x + 1;
	const right = frame.x + frame.w - 1;
	const top = BOARD.z + 1;
	const bottom = BOARD.z - BOARD.h - 1;
	out.push(
		D(
			[
				at(left, BOARD_Y, top),
				at(right, BOARD_Y, top),
				at(left, BOARD_Y, bottom),
				at(right, BOARD_Y, bottom),
			],
			{ size: 0.45 },
		),
	);

	return out.join("");
}

function lockers() {
	// A row of school lockers, each with a vent, a handle and a number plate.
	const out: string[] = [];

	for (let i = 0; i < LOCKERS.n; i++) {
		const x = LOCKERS.x + i * LOCKERS.w;
		out.push(box(x, WALL_Y, LOCKERS.w - 0.6, LOCKERS.d, 0, LOCKERS.h, i % 2 ? "lo" : "mid", 0.4));
		const face = WALL_Y + LOCKERS.d;
		const vents = [];

		for (let v = 0; v < 3; v++) {
			const z = LOCKERS.h - 6 - v * 2;
			vents.push(k.segment([x + 3, face, z], [x + LOCKERS.w - 3.6, face, z], P));
		}

		out.push(L(vents.join(""), { tone: "faint" }));
		out.push(D([at(x + LOCKERS.w - 3, face, 19)], { size: 0.55 }));
	}

	// The school's banner above the lockers: the Experiment's short name.
	const sign = { x: LOCKERS.x + 6, y: WALL_Y, w: 84, d: 1.4, r: 0.4 };
	out.push(S(k.slabOf(sign, 40, 9, P, 3, 0.3), { tone: "mid" }));
	out.push(
		k.faceTextSvg(
			k.sideMatrix([sign.x + sign.w / 2, sign.y + sign.d], 43, P, "left"),
			(experiment.formerTitle ?? experiment.topic).toUpperCase(),
			{ size: 4.6, tone: "lo", anchor: "middle" },
		),
	);

	return out.join("");
}

function cabinet() {
	// The register cabinet: three drawers with handles, and the open register on top.
	const { x, y, w, d } = CABINET;
	const out = [box(x, y, w, d, 0, 26, "mid", 0.6)];
	const face = y + d;

	for (const z of [8.6, 17.2]) {
		out.push(L(k.segment([x + 0.8, face, z], [x + w - 0.8, face, z], P), { tone: "faint" }));
	}

	out.push(
		D(
			[4.3, 12.9, 21.5].map((z) => at(x + w / 2, face, z)),
			{ size: 0.6 },
		),
	);
	out.push(`<g class="ryow-register">`);
	const book = { x: x + 4, y: y + 3, w: w - 8, d: d - 6, r: 0.6 };
	out.push(S(k.slabOf(book, 26, 1.6, P, 3, 0.3), { tone: "hi" }));
	const rules = [];

	for (let i = 1; i < 4; i++) {
		const ry = book.y + i * 2;
		rules.push(k.lineOnTop([book.x + 2, ry], [book.x + book.w / 2 - 1.5, ry], 27.6, P));
		rules.push(k.lineOnTop([book.x + book.w / 2 + 1.5, ry], [book.x + book.w - 2, ry], 27.6, P));
	}

	out.push(L(rules.join(""), { tone: "mid", free: true }));
	out.push(
		L(k.lineOnTop([book.x + book.w / 2, book.y], [book.x + book.w / 2, book.y + book.d], 27.6, P), {
			tone: "lo",
		}),
	);
	out.push("</g>");

	return out.join("");
}

function secretary() {
	// The school secretary: a desk robot with a weighted base, a torso, a visor and a clipboard.
	const { x, y } = SECRETARY;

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

function desk() {
	const out = [S(k.slabOf(DESK, 0, DESK_Z - 2, P, 3, 0.6), { tone: "mid" })];
	out.push(L(k.sideSeam(DESK, 6, P), { tone: "faint" }));
	const face = DESK.y + DESK.d;

	for (const x of [-12, 12]) {
		out.push(L(k.segment([x, face, 8], [x, face, DESK_Z - 4], P), { tone: "faint" }));
	}

	out.push(S(k.slabOf(k.insetPlan(DESK, -1.5), DESK_Z - 2, 2, P, 3, 0.5), { tone: "mid" }));
	// A sign-up pad and a pen, a paper tray, and a bell for the next student.
	const pad = { x: -24, y: 12, w: 14, d: 9, r: 0.4 };
	out.push(S(k.slabOf(pad, DESK_Z, 0.6, P, 2), { tone: "hi", crease: "none" }));
	const lines = [];

	for (let i = 1; i < 4; i++) {
		lines.push(
			k.lineOnTop(
				[pad.x + 2, pad.y + i * 2.2],
				[pad.x + pad.w - 2, pad.y + i * 2.2],
				DESK_Z + 0.6,
				P,
			),
		);
	}

	out.push(L(lines.join(""), { tone: "lo", free: true }));
	out.push(L(k.segment([-8, 14, DESK_Z + 0.5], [-3, 19, DESK_Z + 0.5], P), { tone: "mid" }));
	out.push(box(10, 11, 16, 10, DESK_Z, 3, "mid", 0.4));
	out.push(box(11.5, 12.5, 13, 7, DESK_Z + 3, 0.6, "hi", 0.2));
	out.push(S(k.cylinder(32, 16, 2.6, DESK_Z, 1, P, 20), { tone: "mid" }));
	out.push(S(k.cylinder(32, 16, 1.8, DESK_Z + 1, 2, P, 20, 0.8), { tone: "hi" }));

	return out.join("");
}

function student() {
	// The student: shoes, legs, a jumper, a backpack, arms at the sides and a head.
	const { x, y } = STUDENT;
	const out = [
		`<path class="iso-halo" d="${k.haloOf({ x: x - 6, y: y - 4, w: 12, d: 8, r: 4 }, 0, 0.1, P)}" style="filter:blur(3px)"/>`,
	];

	for (const dx of [-2.4, 2.4]) {
		out.push(
			S(k.slabOf({ x: x + dx - 1.6, y: y - 3.4, w: 3.2, d: 5, r: 1.2 }, 0, 1.8, P, 3), {
				tone: "lo",
			}),
		);
		out.push(S(k.cylinder(x + dx, y, 1.5, 1.8, 14, P, 14), { tone: "mid", crease: "none" }));
	}

	out.push(box(x - 4, y - 6, 8, 3.4, 18, 11, "lo", 0.6));
	out.push(
		S(k.slabOf({ x: x - 4.8, y: y - 2.6, w: 9.6, d: 5.2, r: 2.4 }, 15.8, 13, P, 6, 0.8), {
			tone: "mid",
		}),
	);

	for (const dx of [-5.8, 5.8]) {
		out.push(S(k.cylinder(x + dx, y, 1.2, 17, 11, P, 12), { tone: "mid", crease: "none" }));
	}

	out.push(S(k.cylinder(x, y, 1.3, 28.8, 1.4, P, 12), { tone: "mid", crease: "none" }));
	out.push(S(k.cylinder(x, y, 3.2, 30.2, 6.6, P, 28, 1.4), { tone: "hi" }));
	out.push(S(k.cylinder(x, y + 0.4, 3.4, 35.4, 1.8, P, 28, 1), { tone: "lo" }));

	return out.join("");
}

const ART = {
	corridor: corridor(),
	noticeboard: noticeboard(),
	lockers: lockers(),
	cabinet: cabinet(),
	secretary: secretary(),
	desk: desk(),
	student: student(),
};
const BOARD_AT = k.sideMatrix([BOARD.x, BOARD_Y], BOARD.z, P, "left");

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
	studentAtDesk: pin(STUDENT.x, STUDENT.y, 42),
	studentAtBoard: pin(READ.x, READ.y, 42),
	secretary: pin(SECRETARY.x, SECRETARY.y, 46),
	cabinet: pin(SECRETARY.x, SECRETARY.y + TRIP_Y, 46),
};
// On a phone, moved just enough that two bubbles of one Step don't overlap.
const PHONE_BOARD = { ...SAYS.studentAtBoard, top: `calc(${SAYS.studentAtBoard.top} - 8px)` };
const PHONE_SECRETARY = { ...SAYS.secretary, top: `calc(${SAYS.secretary.top} - 24px)` };
// One colour per kind of content, shared with the legend: olive old copy, yellow name, teal register.
const TINT_CSS = `
.iso{--ryow-old:#7a785f;--ryow-yours:var(--primary);--ryow-register:#00696c}
.dark .iso{--ryow-old:#cbc998;--ryow-register:#7dd5d7}
.ryow-register{--tint:var(--ryow-register);--tint-line:var(--ryow-register)}
.ryow-register{
  --anatomy-paper:color-mix(in oklab,var(--tint) 14%,var(--anatomy-card));--anatomy-face:var(--anatomy-paper);
  --anatomy-top:color-mix(in oklab,var(--tint) 30%,var(--anatomy-card));--anatomy-lit-top:var(--anatomy-top);
  --anatomy-shade-0:color-mix(in oklab,var(--tint) 46%,var(--anatomy-card));--anatomy-shade-1:color-mix(in oklab,var(--tint) 40%,var(--anatomy-card));
  --anatomy-shade-2:color-mix(in oklab,var(--tint) 34%,var(--anatomy-card));--anatomy-shade-3:color-mix(in oklab,var(--tint) 28%,var(--anatomy-card));
  --anatomy-lit-shade:var(--anatomy-shade-1);
  --anatomy-hi:var(--tint-line);--anatomy-mid:var(--tint-line);--anatomy-lo:color-mix(in oklab,var(--tint-line) 60%,var(--anatomy-card));--anatomy-lit:var(--tint-line)}
.iso .iso-plate{padding:40px 8px 44px}
@keyframes ryow-up{to{opacity:1}}
@keyframes ryow-down{to{opacity:0}}
@keyframes ryow-trip{0%,100%{transform:none}40%,60%{transform:${along([0, TRIP_Y, 0])}}}`;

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
	children,
}: {
	out: boolean;
	first: k.Point3;
	second: k.Point3;
	children: ReactNode;
}) {
	const none: k.Point3 = [0, 0, 0];

	return (
		<g
			className={motion}
			style={{ ...glide(WALK / 2, out ? 0 : WALK / 2), transform: along(out ? first : none) }}
		>
			<g
				className={motion}
				style={{ ...glide(WALK / 2, out ? WALK / 2 : 0), transform: along(out ? second : none) }}
			>
				{children}
			</g>
		</g>
	);
}

// The tints serve both views, so the wrapper renders them once.
const tints = (
	<style href="anatomy-iso-ryow" precedence="default">
		{k.ISO_CSS + TINT_CSS}
	</style>
);

/** Two views of the same Step and Trace, one at a time: the Analogy (the school corridor) and the Technical view (the two sign-ups on one clock). */
export default function Visualization(props: VisualizationProps) {
	return (
		<div className="iso w-full">
			{tints}
			<ViewSwitch analogy={<Corridor {...props} />} technical={<Swimlane {...props} />} />
		</div>
	);
}

/**
 * A school corridor. The student signs up for chess; the secretary writes "old" on its sheet and leaves
 * it up, so the student's next look misses their name until a new copy goes up. Then the student signs
 * up for drama; the secretary takes its sheet down and copies a new one before answering.
 */
function Corridor(props: VisualizationProps) {
	const {
		stage,
		name,
		atDesk,
		chessNames,
		dramaNames,
		dramaBefore,
		chessOld,
		dramaDown,
		trip,
		behind,
		copied,
		dramaMs,
		staleMs,
		readout,
	} = story(props);

	return (
		<figure className="iso flex w-full max-w-[80rem] flex-col items-center gap-6">
			<div className="iso-plate w-full">
				<div aria-hidden="true" className="iso-plate-corners">
					<span className="iso-plate-corner" data-corner="fig">
						Fig 1
					</span>
					<span className="iso-plate-corner" data-corner="title">
						Two sign-ups, one board
					</span>
					<span className="iso-plate-corner" data-corner="hint">
						← → step the sign-ups
					</span>
					<span className="iso-plate-corner" data-corner="readout">
						{readout}
					</span>
				</div>
				<SceneWithPanel rows={behind} stage={stage}>
					<div className="relative">
						<svg
							aria-label={`A school corridor: a noticeboard with a chess sheet and a drama sheet, the office desk with its secretary, and the register cabinet behind it. Now: ${readout}.`}
							className="iso-svg"
							role="img"
							viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
						>
							<g dangerouslySetInnerHTML={html(ART.corridor + ART.noticeboard)} />
							<Board
								chess={chessNames}
								chessOld={chessOld}
								drama={dramaNames}
								dramaBefore={dramaBefore}
								dramaDown={dramaDown}
								dramaBack={WALK + trip}
								name={name}
							/>
							<g dangerouslySetInnerHTML={html(ART.lockers + ART.cabinet)} />
							{/* Keyed by Step, so each trip to the register starts from the desk. */}
							<g
								className="motion-reduce:[animation:none]!"
								key={stage}
								style={{ animation: trip ? `ryow-trip ${trip}ms ${ease} ${WALK}ms both` : "none" }}
							>
								<g dangerouslySetInnerHTML={html(ART.secretary)} />
							</g>
							<g dangerouslySetInnerHTML={html(ART.desk)} />
							<Walk
								first={[READ.x - STUDENT.x, 0, 0]}
								out={!atDesk}
								second={[0, READ.y - STUDENT.y, 0]}
							>
								<g dangerouslySetInnerHTML={html(ART.student)} />
							</Walk>
						</svg>
						{/* Speech bubbles: HTML over the figure, so the words stay readable at any size. */}
						<Say
							at={SAYS.studentAtBoard}
							phoneAt={PHONE_BOARD}
							oneLine
							on={stage === stepAt("board")}
						>
							Chess and drama? I'll join both!
						</Say>
						<Say at={SAYS.studentAtDesk} oneLine delay={WALK} on={stage === stepAt("chess-signup")}>
							Chess club, please!
						</Say>
						<Say
							at={SAYS.secretary}
							phoneAt={PHONE_SECRETARY}
							oneLine
							delay={WALK + 900}
							on={stage === stepAt("chess-signup")}
						>
							Done! I'll mark the sheet old.
						</Say>
						<Say
							at={SAYS.studentAtBoard}
							phoneAt={PHONE_BOARD}
							oneLine
							delay={WALK}
							on={stage === stepAt("stale")}
						>
							<span className="text-[var(--ryow-old)]">Where's my name?</span>
						</Say>
						<Say at={SAYS.cabinet} oneLine delay={WALK + trip / 2} on={stage === stepAt("stale")}>
							Copying a new sheet…
						</Say>
						<Say
							at={SAYS.studentAtBoard}
							phoneAt={PHONE_BOARD}
							oneLine
							on={stage === stepAt("refreshed")}
						>
							There it is: <b className="rounded bg-primary/40 px-1">{name}</b>
						</Say>
						<Say at={SAYS.studentAtDesk} oneLine delay={WALK} on={stage === stepAt("drama-signup")}>
							And drama, please!
						</Say>
						<Say
							at={SAYS.secretary}
							phoneAt={PHONE_SECRETARY}
							oneLine
							delay={WALK + trip}
							on={stage === stepAt("drama-signup")}
						>
							Here's the new sheet: <b className="rounded bg-primary/40 px-1">{name}</b>
						</Say>
						<Say
							at={SAYS.studentAtBoard}
							phoneAt={PHONE_BOARD}
							oneLine
							delay={WALK}
							on={stage === stepAt("compare")}
						>
							Chess was quick. Drama was sure.
						</Say>
					</div>
				</SceneWithPanel>
			</div>
			<figcaption className="iso-legend">
				<span className="iso-keys">
					{/* Each time shows from the Step that tells it, so the legend never gives an ending away. */}
					<Key color="var(--ryow-old)">
						Old chess sheet: served at once without your name
						{stage >= stepAt("stale") ? `, in ${ms(staleMs)}` : ""}
					</Key>
					<Key color="var(--ryow-yours)">
						Your name
						{stage >= stepAt("refreshed")
							? `: on the chess sheet ${ms(copied)} after your look`
							: ""}
						{stage >= stepAt("drama-signup") ? `, in the drama answer after ${ms(dramaMs)}` : ""}
					</Key>
					<Key color="var(--ryow-register)">
						Register: the slow source every new sheet is copied from
					</Key>
				</span>
				<span className="iso-caption">
					The noticeboard is the page every visitor sees. Each sheet is one cached copy, with its
					tag written on top.
				</span>
			</figcaption>
		</figure>
	);
}

/** The noticeboard, drawn in the back wall's plane: one sheet per club, its names read from the Trace. */
function Board(props: {
	chess: string[];
	drama: string[];
	/** The drama names before this Run's sign-up, on the sheet that comes down. */
	dramaBefore: string[];
	chessOld: boolean;
	dramaDown: boolean;
	/** When the drama sheet goes back up on its sign-up's Step: after the walk and the secretary's trip. */
	dramaBack: number;
	name: string;
}) {
	const line = { vectorEffect: "non-scaling-stroke" } as const;

	return (
		<g className="font-sans" textRendering="geometricPrecision" transform={BOARD_AT}>
			{/* The cork. */}
			<rect
				fill="var(--anatomy-lo)"
				fillOpacity="0.18"
				height={BOARD.h}
				rx="0.8"
				stroke="var(--anatomy-mid)"
				strokeWidth="0.6"
				style={line}
				width={BOARD.w}
			/>
			<Sheet
				club="chess"
				names={props.chess}
				old={props.chessOld}
				x={SHEET.chess}
				you={props.name}
			/>
			{/* On the drama sign-up's Step, the old sheet comes down as the student reaches the desk, and the
			new one goes up when the secretary is back from the register. */}
			{props.dramaDown ? (
				<>
					<g
						className="animate-[ryow-down_300ms_ease_forwards] motion-reduce:hidden"
						style={{ animationDelay: `${WALK}ms` }}
					>
						<Sheet
							club="drama"
							names={props.dramaBefore}
							old={false}
							x={SHEET.drama}
							you={props.name}
						/>
					</g>
					<g
						className="animate-[ryow-up_300ms_ease_forwards] opacity-0 motion-reduce:animate-none motion-reduce:opacity-100"
						style={{ animationDelay: `${props.dramaBack}ms` }}
					>
						<Sheet club="drama" names={props.drama} old={false} x={SHEET.drama} you={props.name} />
					</g>
				</>
			) : (
				<Sheet club="drama" names={props.drama} old={false} x={SHEET.drama} you={props.name} />
			)}
			{/* Pins stay in the cork while a sheet is down. */}
			{[SHEET.chess, SHEET.drama].map((x) => (
				<circle cx={x + SHEET.w / 2} cy="3.4" fill="var(--anatomy-mid)" key={x} r="1" />
			))}
		</g>
	);
}

/** One club's sheet: the club on top (its tag), then its names; this Run's name highlighted. */
function Sheet({
	club,
	names,
	old,
	x,
	you,
}: {
	club: string;
	names: string[];
	old: boolean;
	x: number;
	you: string;
}) {
	const line = { vectorEffect: "non-scaling-stroke" } as const;
	const ink = old ? "var(--ryow-old)" : "var(--anatomy-hi)";

	return (
		<g data-sheet={club} transform={`translate(${x} 2)`}>
			<rect
				fill={old ? "var(--ryow-old)" : "var(--anatomy-card)"}
				fillOpacity={old ? 0.16 : 1}
				height={SHEET.h}
				rx="0.4"
				stroke={ink}
				strokeWidth="0.5"
				style={line}
				width={SHEET.w}
			/>
			<text fill={ink} fontSize="4.4" fontWeight="800" x="3" y="9">
				{`${club.toUpperCase()} CLUB`}
			</text>
			<line stroke={ink} strokeWidth="0.4" style={line} x1="3" x2={SHEET.w - 3} y1="11" y2="11" />
			{names.map((n, i) => (
				<g key={`${i}-${n}`}>
					{n === you ? (
						<rect
							fill="var(--ryow-yours)"
							height="4.2"
							rx="0.8"
							width={n.length * 2 + 3}
							x="2"
							y={12.4 + i * 4.4}
						/>
					) : null}
					<text fill={n === you ? "#1a1a1a" : ink} fontSize="3.6" x="3.5" y={15.6 + i * 4.4}>
						{n}
					</text>
				</g>
			))}
			{old ? (
				<text
					fill="var(--ryow-old)"
					fontSize="11"
					fontStyle="italic"
					fontWeight="800"
					opacity="0.8"
					textAnchor="middle"
					transform={`rotate(-14 ${SHEET.w / 2} 20)`}
					x={SHEET.w / 2}
					y="24"
				>
					OLD
				</text>
			) : null}
		</g>
	);
}
