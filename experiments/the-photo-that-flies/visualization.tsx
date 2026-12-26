"use client";

import type { VisualizationProps } from "@workspace/trace";
import type { CSSProperties } from "react";
import { SceneWithPanel } from "@workspace/design-system/components/behind-the-scene";
import { Key, Say } from "@workspace/design-system/components/scene-text";
import * as k from "@workspace/iso-kit";
import experiment from "./experiment";
import { NAME, stepAt, story } from "./story";

// World units: x along the back wall, y toward the viewer, z up. Built once at module load.
const W = 600;
const H = 400;
// The part of the W × H canvas the scene is drawn in: the frame crops to it so the scene fills the figure.
const VIEW = { x: 66, y: 2, w: 468, h: 396 };
const FLOOR = { x: -162, y: -62, w: 324, d: 124, r: 2 };
const SLAB = 8; // the floor's thickness
const BACK = FLOOR.y + 4; // the front face of the back wall
const WALL = 170;
const BOARD = { x: -152, z: 42, w: 222, h: 104 }; // the animation board: the browser tab
const FACE = BACK + 3.2; // the front face of the board
const EASEL = { x: 66, y: -32, ledge: 30 };
const DESK = { x: -140, y: 20, w: 62, d: 28, top: 22 };
const CAMERA = { x: -50, y: 34, z: 34 };
const ASSISTANT = { x: -68, y: 36 };
const LEAD = { x: 34, y: 34 };

// The two drawings on the board, in the board's own plane: u to the right, v down, from its top left.
const SMALL = { u: 12, v: 48, w: 36 };
const LARGE = { u: 116, v: 26, w: 84 };
const MARGIN = 3; // the paper around a drawing
const CAPTION = 11; // the strip of paper under it, where its label is written
const IN_BETWEENS = [0.25, 0.5, 0.75];

const P = k.fitProjection(
	[...k.boxCorners(FLOOR, -SLAB, 0), [FLOOR.x, BACK, WALL], [FLOOR.x + FLOOR.w, BACK, WALL]],
	W,
	H,
	{ pad: 6, azimuth: 62 },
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
) => S(k.slabOf({ x, y, w, d, r: 0.6 }, z, h, P, 3, bevel), { tone });
const front = (x: number, y: number, z: number) => k.sideMatrix([x, y], z, P, "left");

/** An open or closed line on a plane facing the viewer, from its x and z corners. */
const upright = (y: number, corners: [number, number][], closed = false) =>
	k.pathOf(
		k.pointsAt(
			corners.map(([x, z]): k.Point3 => [x, y, z]),
			P,
		),
		closed,
	);

function room() {
	const out = [`<path class="iso-halo" d="${k.haloOf(FLOOR, -SLAB, SLAB, P)}"/>`];
	out.push(S(k.slabOf(FLOOR, -SLAB, SLAB, P, 4, 1), { tone: "mid" }));
	const planks = [];

	for (let y = BACK + 12; y < FLOOR.y + FLOOR.d; y += 12) {
		planks.push(k.lineOnTop([FLOOR.x, y], [FLOOR.x + FLOOR.w, y], 0, P));
	}

	out.push(L(planks.join(""), { tone: "faint" }));
	out.push(box(FLOOR.x, FLOOR.y, FLOOR.w, 4, 0, WALL, "lo", 0.6));
	// A skirting board and a picture rail, so the wall isn't bare.
	out.push(box(FLOOR.x, BACK, FLOOR.w, 1.2, 0, 5, "lo", 0.3));
	out.push(box(FLOOR.x, BACK, FLOOR.w, 1.2, 150, 1.6, "lo", 0.3));

	return out.join("");
}

function shelf() {
	// Film cans and a row of pencil pots on a shelf above the easel.
	const { x, z } = { x: 88, z: 122 };
	const out = [box(x, BACK, 66, 12, z, 2, "mid", 0.3)];

	for (const [i, h] of [3.4, 3.4, 3.4].entries()) {
		out.push(S(k.cylinder(x + 12, BACK + 6, 6, z + 2 + i * h, h, P, 28, 0.4), { tone: "mid" }));
	}

	for (const px of [32, 42]) {
		out.push(S(k.cylinder(x + px, BACK + 6, 3, z + 2, 6, P, 20, 0.3), { tone: "mid" }));
		const pencils = [-1.4, 0, 1.4].map((dx) =>
			k.segment([x + px + dx, BACK + 6, z + 8], [x + px + dx * 1.8, BACK + 6, z + 13], P),
		);
		out.push(L(pencils.join(""), { tone: "mid", free: true }));
	}

	out.push(box(x + 50, BACK + 2, 11, 8, z + 2, 3, "lo", 0.2));
	out.push(box(x + 51, BACK + 2.6, 9, 7, z + 5, 2.4, "mid", 0.2));

	return out.join("");
}

function board() {
	// The animation board, framed like a browser tab: a bar with three buttons, and a peg rail below.
	const { x, z, w, h } = BOARD;
	const out = [box(x - 3, BACK, w + 6, 2.4, z - 3, h + 6, "mid", 0.6)];
	out.push(box(x, BACK + 2.4, w, 0.8, z, h, "hi", 0.2));
	const bar = z + h - 12;
	out.push(L(k.segment([x, FACE, bar], [x + w, FACE, bar], P), { tone: "mid" }));
	out.push(
		D(
			[6, 11, 16].map((dx) => at(x + dx, FACE, z + h - 6)),
			{ size: 1.2, tone: "mid" },
		),
	);
	const address: [number, number][] = [
		[x + 24, bar + 2.5],
		[x + w - 8, bar + 2.5],
		[x + w - 8, bar + 9.5],
		[x + 24, bar + 9.5],
	];
	out.push(L(upright(FACE, address, true), { tone: "lo" }));
	out.push(box(x + 6, FACE, w - 12, 3, z - 1, 2, "lo", 0.3));

	return out.join("");
}

function sign() {
	return k.faceTextSvg(
		front(BOARD.x + BOARD.w / 2, BACK + 0.4, 157),
		(experiment.formerTitle ?? experiment.topic).toUpperCase(),
		{ size: 8, tone: "mid", anchor: "middle" },
	);
}

function cabinet() {
	// A flat-file cabinet under the board, where finished drawings are kept: three wide drawers.
	const { x, y, w, d } = { x: -40, y: BACK + 1.2, w: 78, d: 20 };
	const out = [box(x, y, w, d, 0, 3, "lo", 0.2), box(x, y, w, d, 3, 27, "mid", 0.5)];

	for (const z of [5, 13.5, 22]) {
		const drawer = { x: x + 2, y: y + d, w: w - 4, d: 0.8, r: 0.3 };
		out.push(S(k.slabOf(drawer, z, 7, P, 2, 0.2), { tone: "mid" }));
		out.push(box(x + 14, y + d + 0.8, 8, 1.2, z + 3, 1.2, "hi", 0.1));
		out.push(box(x + w - 22, y + d + 0.8, 8, 1.2, z + 3, 1.2, "hi", 0.1));
	}

	return out.join("");
}

function easel() {
	// Two front legs, a mast, a crossbar and the ledge the large drawing stands on.
	const { x, y, ledge } = EASEL;

	return [
		box(x + 43, y - 10, 3, 2, 0, 116, "lo", 0.2),
		box(x + 18, y - 3, 3, 2, 0, 108, "mid", 0.2),
		box(x + 72, y - 3, 3, 2, 0, 108, "mid", 0.2),
		box(x + 14, y - 3.4, 65, 2.4, 102, 3, "mid", 0.2),
		box(x - 2, y - 2, 94, 7, ledge - 3, 3, "mid", 0.3),
	].join("");
}

function desk() {
	// The assistant's animation desk: a slanted light box with peg holes, a stack of paper and a lamp.
	const { x, y, w, d, top } = DESK;
	const out = [];

	for (const [lx, ly] of k.corners({ x, y, w, d, r: 0 }, 2)) {
		out.push(box(lx - 1, ly - 1, 2, 2, 0, top, "lo", 0.2));
	}

	out.push(box(x, y, w, d, top, 2.4, "mid", 0.4));
	out.push(S(k.cylinder(x + 40, y + 14, 11, top + 2.4, 1.4, P, 40, 0.3), { tone: "hi" }));
	out.push(L(k.ring(x + 40, y + 14, 9, top + 3.8, P, 40), { tone: "lo" }));
	const pegs = [-4, 0, 4].map((dx) => at(x + 40 + dx, y + 20.5, top + 3.8));
	out.push(D(pegs, { size: 0.6, tone: "mid" }));

	for (let i = 0; i < 4; i++) {
		out.push(box(x + 6 + (i % 2), y + 10, 16, 12, top + 2.4 + i, 1, "mid", 0.1));
	}

	// The lamp: a foot, two arms and a shade over the light box.
	out.push(S(k.cylinder(x + 18, y + 5, 3.4, top + 2.4, 1.2, P, 20, 0.3), { tone: "mid" }));
	const arm = [
		k.segment([x + 18, y + 5, top + 3.6], [x + 12, y + 5, top + 17], P),
		k.segment([x + 12, y + 5, top + 17], [x + 28, y + 7, top + 23], P),
	];
	out.push(L(arm.join(""), { tone: "mid" }));
	out.push(S(k.cylinder(x + 30, y + 7, 4, top + 18, 4.6, P, 24, 1), { tone: "mid" }));

	return out.join("");
}

function camera() {
	// The copy camera on its tripod, with a film reel on top. It faces the board.
	const { x, y, z } = CAMERA;
	const legs = [
		[-8, 6],
		[8, 6],
		[0, -8],
	].map(([dx = 0, dy = 0]) => k.segment([x + dx, y + dy, 0], [x, y, z], P));

	return [
		L(legs.join(""), { tone: "mid" }),
		S(k.cylinder(x, y - 9, 2.6, z + 1.4, 5, P, 18, 0.3), { tone: "mid" }),
		box(x - 4.5, y - 7, 9, 14, z, 9, "hi", 0.5),
		S(k.cylinder(x, y - 2.4, 4, z + 9, 2.4, P, 24, 0.4), { tone: "mid" }),
		S(k.cylinder(x, y + 4, 3, z + 9, 2.4, P, 24, 0.4), { tone: "mid" }),
	].join("");
}

function bin() {
	// A waste-paper bin, with two crumpled drawings that missed it.
	const [x, y] = [126, 34];

	return [
		S(k.cylinder(x, y, 8, 0, 15, P, 28, 0.6), { tone: "mid" }),
		L(k.ring(x, y, 6.6, 15, P, 28), { tone: "lo" }),
		L(k.sideArc(x, y, 8, 11, P, 28), { tone: "faint" }),
		S(k.cylinder(x + 14, y + 6, 2.4, 0, 3, P, 7, 1), { tone: "mid" }),
		S(k.cylinder(x + 2, y + 15, 2, 0, 2.6, P, 6, 0.9), { tone: "mid" }),
	].join("");
}

function person(x: number, y: number, shirt: k.Tone) {
	// An animator: boots, legs, a shirt in their tone, arms at the sides and a head.
	const shadow = k.haloOf({ x: x - 6, y: y - 4, w: 12, d: 8, r: 4 }, 0, 0.1, P);
	const out = [`<path class="iso-halo" d="${shadow}" style="filter:blur(3px)"/>`];

	for (const dx of [-2.4, 2.4]) {
		const boot = { x: x + dx - 1.6, y: y - 3.4, w: 3.2, d: 5, r: 1.2 };
		out.push(S(k.slabOf(boot, 0, 1.8, P, 3), { tone: "lo" }));
		out.push(S(k.cylinder(x + dx, y, 1.5, 1.8, 15, P, 14), { tone: "mid", crease: "none" }));
	}

	const body = { x: x - 5.2, y: y - 2.8, w: 10.4, d: 5.6, r: 2.6 };
	out.push(S(k.slabOf(body, 16.8, 13, P, 6, 0.8), { tone: shirt }));

	for (const dx of [-6.2, 6.2]) {
		out.push(S(k.cylinder(x + dx, y, 1.3, 19, 10, P, 12), { tone: "mid", crease: "none" }));
	}

	out.push(S(k.cylinder(x, y, 1.4, 29.8, 1.6, P, 12), { tone: "mid", crease: "none" }));
	out.push(S(k.cylinder(x, y, 3.4, 31.4, 7, P, 28, 1.4), { tone: "hi" }));

	return out.join("");
}

const ART = {
	back: room() + shelf() + board() + sign() + cabinet() + easel(),
	front:
		desk() +
		camera() +
		person(ASSISTANT.x, ASSISTANT.y, "lo") +
		person(LEAD.x, LEAD.y, "hi") +
		bin(),
};
const html = (markup: string) => ({ __html: markup });

// The board's plane as an SVG transform: inside it, one unit is one world unit, u right and v down.
const ON_BOARD = front(BOARD.x, FACE, BOARD.z + BOARD.h);

/** The Demo's photo, public/photo.svg, drawn `w` units wide in the board's plane. */
function Photo({ w }: { w: number }) {
	return (
		<g transform={`scale(${w / 600})`}>
			<rect fill="#f6b26b" height="400" width="600" />
			<circle cx="420" cy="190" fill="#fff2cc" r="60" />
			<path d="M0 320 Q200 140 380 280 T600 260 V400 H0 Z" fill="#38761d" />
		</g>
	);
}

/** A drawing: a sheet of paper with the photo on it and its label written underneath. */
function Drawing({ u, v, w }: { u: number; v: number; w: number }) {
	const h = (w * 2) / 3;

	return (
		<g transform={`translate(${u} ${v})`}>
			<path
				className="sheet"
				d={`M${-MARGIN} ${-MARGIN}H${w + MARGIN}V${h + CAPTION}H${-MARGIN}Z`}
			/>
			<Photo w={w} />
			<text className="label" fontSize="7.5" textAnchor="middle" x={w / 2} y={h + 8}>
				{NAME}
			</text>
		</g>
	);
}

/** Where the photo is on its way from the small drawing (0) to the large one (1). */
function frameAt(f: number) {
	const between = (from: number, to: number) => from + (to - from) * f;

	return {
		u: between(SMALL.u, LARGE.u),
		v: between(SMALL.v, LARGE.v),
		w: between(SMALL.w, LARGE.w),
	};
}

function flyTo(f: number) {
	const { u, v, w } = frameAt(f);

	return `translate(${u.toFixed(2)}px, ${v.toFixed(2)}px) scale(${(w / SMALL.w).toFixed(4)})`;
}

/** Corner marks around the small drawing: the browser holds a snapshot of it. */
const SNAPSHOT = (() => {
	const pad = MARGIN + 3;
	const [left, top] = [SMALL.u - pad, SMALL.v - pad];
	const [right, bottom] = [SMALL.u + SMALL.w + pad, SMALL.v + (SMALL.w * 2) / 3 + CAPTION + 3];
	const arm = 8;

	return [
		`M${left} ${top + arm}V${top}H${left + arm}`,
		`M${right - arm} ${top}H${right}V${top + arm}`,
		`M${right} ${bottom - arm}V${bottom}H${right - arm}`,
		`M${left + arm} ${bottom}H${left}V${bottom - arm}`,
	].join("");
})();

// The large drawing hangs on the board; this moves it to the easel, its paper standing on the ledge.
const TO_EASEL = (() => {
	const sheetBottom = BOARD.z + BOARD.h - LARGE.v - (LARGE.w * 2) / 3 - CAPTION;
	const [x, y] = k.axisVector(P, [
		EASEL.x + 3 - (BOARD.x + LARGE.u),
		EASEL.y - FACE,
		EASEL.ledge - sheetBottom,
	]);

	return `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
})();

// Where each speech bubble points, as a share of the figure.
const pin = (x: number, y: number, z: number): CSSProperties => {
	const [px, py] = k.iso([x, y, z], P);

	return {
		left: `${((px - VIEW.x) / VIEW.w) * 100}%`,
		top: `${((py - VIEW.y) / VIEW.h) * 100}%`,
	};
};

const SAYS = {
	assistant: pin(ASSISTANT.x, ASSISTANT.y, 42),
	lead: pin(LEAD.x, LEAD.y, 42),
};
// One colour per kind of content, shared with the legend: the name, the snapshot and the in-betweens.
const TINT_CSS = `
.iso{--name:#7a3fb0;--snapshot:#00696c;--between:var(--primary);--between-line:color-mix(in oklab,var(--primary) 55%,#000)}
.dark .iso{--name:#cfa8f5;--snapshot:#7dd5d7;--between-line:var(--primary)}
.iso .sheet{fill:var(--anatomy-face);stroke:var(--anatomy-mid);stroke-width:var(--anatomy-weight)}
.iso .label{fill:var(--name);font-family:var(--anatomy-mono);font-weight:600}
.iso .snapshot{fill:none;stroke:var(--snapshot);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.iso .frame{fill:none;stroke:var(--between-line);stroke-width:1.6}
.iso .iso-plate{padding:40px 8px 44px}`;

const FLIGHT = 900; // slower than the recorded flight, so the eye can follow it
const ease = "cubic-bezier(0.77, 0, 0.175, 1)";
// Transitions, not keyframes: stepping quickly retargets the motion instead of queueing it.
// Important, so it beats the inline `transition` each part sets.
const motion = "motion-reduce:transition-none!";
/** A part that moves or fades to its place, or is there at once when nothing `moves`. */
const glide = (moves: boolean, style: CSSProperties, delay = 0): CSSProperties => ({
	...style,
	transition: moves
		? `transform ${FLIGHT}ms ${ease} ${delay}ms, opacity 400ms ease ${delay}ms`
		: "none",
});

/**
 * A cartoon studio. The board is the browser tab. The small drawing hangs on it and the large one
 * waits on the easel; both have the same label (the `<ViewTransition>` name). The photo flies from
 * one to the other through in-between frames, and jumps straight back on the browser's Back.
 */
export default function Visualization(props: VisualizationProps) {
	const { stage, behind, words, readout, ...studio } = story(props);

	return (
		<figure className="iso flex w-full max-w-[80rem] flex-col items-center gap-6">
			<style href="anatomy-iso-cartoon-studio" precedence="default">
				{k.ISO_CSS + TINT_CSS}
			</style>
			<div className="iso-plate w-full">
				<div aria-hidden="true" className="iso-plate-corners">
					<span className="iso-plate-corner" data-corner="fig">
						Fig 1
					</span>
					<span className="iso-plate-corner" data-corner="title">
						{experiment.formerTitle ?? experiment.topic}
					</span>
					<span className="iso-plate-corner" data-corner="hint">
						← → step the flight
					</span>
					<span className="iso-plate-corner" data-corner="readout">
						{readout}
					</span>
				</div>
				<SceneWithPanel rows={behind} stage={stage}>
					<div className="relative">
						<svg
							aria-label={`A cartoon studio. ${words.scene} Now: ${readout}.`}
							className="iso-svg"
							role="img"
							viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
						>
							<g dangerouslySetInnerHTML={html(ART.back)} />
							<Sheets {...studio} />
							<g dangerouslySetInnerHTML={html(ART.front)} />
						</svg>
						<Bubbles stage={stage} />
					</div>
				</SceneWithPanel>
			</div>
			<figcaption className="iso-legend">
				<span className="iso-keys">
					<Key color="var(--name)">{words.name}</Key>
					<Key color="var(--snapshot)">{words.snapshot}</Key>
					<Key color="var(--between)">{words.inBetweens}</Key>
				</span>
				<span className="iso-caption">
					The board is the browser tab. It spreads the flight from left to right and plays it
					slowly. On the real page, the photo grows almost in place.
				</span>
			</figcaption>
		</figure>
	);
}

type Studio = Omit<ReturnType<typeof story>, "stage" | "behind" | "words" | "readout">;

/** Everything on the board that changes: the page's words, both drawings, the in-betweens and the photo. */
function Sheets({ path, heading, drawings, copied, flying, photo, moves }: Studio) {
	const smallOpacity = flying ? 0.45 : 1;

	return (
		<>
			<g transform={ON_BOARD}>
				<text className="iso-face-text" data-tone="mid" fontSize="5.6" x="28" y="8">
					{path}
				</text>
				<text className="iso-face-text" data-tone="hi" fontSize="8.5" x="9" y="26">
					{heading}
				</text>
				<g
					className={motion}
					style={glide(moves, { opacity: drawings.small === "board" ? smallOpacity : 0 })}
				>
					<Drawing {...SMALL} />
				</g>
				<path
					className={`snapshot ${motion}`}
					d={SNAPSHOT}
					style={glide(moves, { opacity: copied ? 1 : 0 })}
				/>
			</g>
			{/* Pinned up faint while the visitor can't see the new page yet. */}
			<g
				className={motion}
				style={glide(moves, {
					transform: drawings.large === "easel" ? TO_EASEL : "none",
					opacity: drawings.large === "board" && photo < 1 ? 0.45 : 1,
				})}
			>
				<g transform={ON_BOARD}>
					<Drawing {...LARGE} />
				</g>
			</g>
			<g transform={ON_BOARD}>
				{IN_BETWEENS.map((f) => {
					const { u, v, w } = frameAt(f);

					return (
						<g
							className={motion}
							data-in-between
							key={f}
							style={glide(moves, { opacity: flying ? 0.35 + f / 2 : 0 }, flying ? f * 500 : 0)}
						>
							<g transform={`translate(${u} ${v})`}>
								<Photo w={w} />
								<path className="frame" d={`M0 0H${w}V${(w * 2) / 3}H0Z`} />
							</g>
						</g>
					);
				})}
				<g className={motion} style={glide(moves, { transform: flyTo(photo) })}>
					<Photo w={SMALL.w} />
					<path
						className={`frame ${motion}`}
						d={`M0 0H${SMALL.w}V${(SMALL.w * 2) / 3}H0Z`}
						style={glide(moves, { opacity: flying ? 1 : 0 })}
					/>
				</g>
			</g>
		</>
	);
}

/** Speech bubbles: HTML over the figure, so the words stay readable at any size. */
function Bubbles({ stage }: { stage: number }) {
	return (
		<>
			<Say at={SAYS.lead} on={stage === stepAt("shown")}>
				Same label, same photo.
			</Say>
			<Say at={SAYS.assistant} on={stage === stepAt("captured")}>
				Hold that pose!
			</Say>
			<Say at={SAYS.lead} on={stage === stepAt("rendered")}>
				Labels match: they're a pair!
			</Say>
			<Say at={SAYS.assistant} on={stage === stepAt("started")}>
				In-betweens, coming up!
			</Say>
			<Say at={SAYS.lead} on={stage === stepAt("finished")}>
				And it lands. Lovely.
			</Say>
			<Say at={SAYS.assistant} on={stage === stepAt("back")}>
				No in-betweens this time.
			</Say>
		</>
	);
}
