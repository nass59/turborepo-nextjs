"use client";

import type { VisualizationProps } from "@workspace/trace";
import type { CSSProperties } from "react";
import { SceneWithPanel } from "@workspace/design-system/components/behind-the-scene";
import { Key, Say } from "@workspace/design-system/components/scene-text";
import { ViewSwitch } from "@workspace/design-system/components/view-switch";
import * as k from "@workspace/iso-kit";
import experiment from "./experiment";
import { FLY, stepAt, story } from "./story";
import ActivityTree from "./activity-tree";

// World units: x across the stage, y toward the audience, z up. Built once at module load.
const W = 600;
const H = 400;
// The part of the W × H canvas the scene is drawn in: the frame crops to it so the scene fills the figure.
const VIEW = { x: 90, y: 2, w: 422, h: 400 };
const FLOOR = { x: -160, y: -62, w: 320, d: 124, r: 2 };
const DECK = 10; // the stage deck's height above the auditorium floor
const BACK = FLOOR.y + 4; // the front face of the back wall
const TOWER = 214; // the gridiron's height, at the top of the fly tower
const PROS = { y: 20, d: 8, x: 116, w: 18, h: 120, header: 14 }; // the proscenium arch
const DROP = { x: -102, w: 204, h: 64, z: 3 }; // a backdrop lowered onto the stage
const UP = 122; // how far a backdrop flies up into the tower
const BARS = { cast: BACK + 8, notes: BACK + 20, spare: BACK + 32 }; // the three bars, back to front
const BOARD = { x: -92, w: 126, z: 12, h: 34 }; // the chalkboard on the notes backdrop
const CLOCK = { x: 72, z: 29, r: 13 }; // the solar clock on the notes backdrop
const BAR_Z = DROP.z + DROP.h; // a lowered backdrop's bar
const SPARE_Z = BAR_Z + UP / 2; // the third bar, empty, parked halfway up
const LAMP = { x: -96, y: 52, z: 36 }; // the spotlight on its stand, on the apron
const MANAGER = { x: 104, y: 46 };
const DESK = { x: 80, y: 38, w: 18, d: 12 };
const RAIL = { x: 154, y: -44, d: 34 }; // the fly operator's rope rail, in the right wing
const OPERATOR = { x: 144, y: -22 };

const P = k.fitProjection(
	[
		...k.boxCorners(FLOOR, -DECK, 0),
		[FLOOR.x, BACK, TOWER + 6],
		[FLOOR.x + FLOOR.w, BACK, TOWER + 6],
	],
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

function stage() {
	const out = [`<path class="iso-halo" d="${k.haloOf(FLOOR, -DECK, DECK, P)}"/>`];
	out.push(S(k.slabOf(FLOOR, -DECK, DECK, P, 4, 1), { tone: "mid" }));
	// The deck's planks run across the stage; the apron's edge carries a row of footlights.
	const planks = [];

	for (let y = BACK + 10; y < FLOOR.y + FLOOR.d; y += 10) {
		planks.push(k.lineOnTop([FLOOR.x + 2, y], [FLOOR.x + FLOOR.w - 2, y], 0, P));
	}

	out.push(L(planks.join(""), { tone: "faint" }));
	const lip = FLOOR.y + FLOOR.d;

	for (let x = -96; x <= 96; x += 24) {
		out.push(box(x - 4, lip - 6, 8, 4, 0, 2.4, "lo", 0.3));
		out.push(S(k.cylinder(x, lip - 4, 1.6, 2.4, 1, P, 12), { tone: "hi", crease: "none" }));
	}

	// The fly tower's back wall, with brick courses and a loading door, up to the gridiron.
	out.push(box(FLOOR.x, FLOOR.y, FLOOR.w, 4, 0, TOWER, "lo", 0.6));
	const courses = [];

	for (let z = 12; z < TOWER; z += 12) {
		courses.push(k.segment([FLOOR.x + 1, BACK, z], [FLOOR.x + FLOOR.w - 1, BACK, z], P));
	}

	out.push(L(courses.join(""), { tone: "faint" }));
	out.push(box(-150, BACK - 0.6, 26, 1.2, 0, 40, "lo", 0.3));
	out.push(D([at(-128, BACK + 0.6, 20)], { size: 0.7, tone: "mid" }));

	// The gridiron: beams across the top of the tower that every bar hangs from.
	for (const y of [BACK + 2, BACK + 14, BACK + 26, BACK + 38]) {
		out.push(box(FLOOR.x + 6, y, FLOOR.w - 12, 3, TOWER - 4, 4, "mid", 0.3));
	}

	return out.join("");
}

function bar(y: number, z: number) {
	// One bar: a pipe across the stage. Its lift lines are drawn by <Lift>, as they shorten.
	return S(k.slabOf({ x: DROP.x - 6, y, w: DROP.w + 12, d: 2, r: 1 }, z, 2, P, 6), { tone: "mid" });
}

function backdrop(y: number, title: string) {
	// A backdrop: a painted cloth on its bar, with a batten along the bottom and its title at the top.
	const { x, w, h, z } = DROP;
	const out = [bar(y, z + h)];
	out.push(S(k.slabOf({ x, y, w, d: 1.2, r: 0.2 }, z, h, P, 2), { tone: "mid" }));
	out.push(box(x - 1, y - 0.4, w + 2, 2, z - 2, 2.4, "lo", 0.3));
	out.push(
		k.faceTextSvg(front(x + w / 2, y + 1.2, z + h - 9), title, {
			size: 5,
			tone: "hi",
			anchor: "middle",
		}),
	);

	return out.join("");
}

function castCloth() {
	// The cast list: the names, painted on the cloth.
	const y = BARS.cast + 1.2;
	const names = ["Juliet", "Romeo", "the Nurse"].map((name, i) =>
		k.faceTextSvg(front(DROP.x + 60, y, DROP.z + 40 - i * 11), name, { size: 6, tone: "mid" }),
	);

	return backdrop(BARS.cast, "CAST LIST") + names.join("");
}

function notesCloth() {
	// The rehearsal notes: a chalkboard for the note and a solar clock that runs only in the light.
	const y = BARS.notes + 1.2;
	const out = [backdrop(BARS.notes, "REHEARSAL NOTES")];
	out.push(
		S(
			k.slabOf({ x: BOARD.x, y, w: BOARD.w, d: 0.8, r: 0.4 }, DROP.z + BOARD.z, BOARD.h, P, 2, 0.3),
			{
				tone: "lo",
			},
		),
	);
	out.push(box(BOARD.x + 6, y + 0.8, BOARD.w - 12, 1.6, DROP.z + BOARD.z - 1, 1.2, "mid", 0.2));

	// The clock's rim and face sit flat on the cloth, a strip of solar cells across the face's top.
	for (const [r, tone] of [
		[CLOCK.r + 1.8, "mid"],
		[CLOCK.r, "lo"],
	] as const) {
		const ring = k.pathOf(k.pointsAt(clockRing(r, y + (r > CLOCK.r ? 0.4 : 0.8)), P), true);
		out.push(`<path class="iso-fill" d="${ring}"/>`, L(ring, { tone }));
	}

	const cells = [];

	for (let cx = -7; cx <= 7; cx += 3.5) {
		cells.push(
			k.segment(
				[CLOCK.x + cx, y + 0.9, DROP.z + CLOCK.z + 6],
				[CLOCK.x + cx, y + 0.9, DROP.z + CLOCK.z + 10],
				P,
			),
		);
	}

	out.push(L(cells.join(""), { tone: "lo", free: true }));

	return out.join("");
}

// A circle of radius r around the clock's centre, upright on the cloth's face at depth y.
const clockRing = (r: number, y: number) =>
	k.circleRing(0, 0, r, 36).map(([cx, cz]): k.Point3 => [CLOCK.x + cx, y, DROP.z + CLOCK.z + cz]);

function proscenium() {
	// The arch in front of the stage: two towers with panel seams and a header with the title.
	const { y, d, x, w, h, header } = PROS;
	const out = [];

	for (const left of [-x - w, x]) {
		out.push(box(left, y, w, d, 0, h, "mid", 0.8));
		out.push(
			L(
				[30, 60, 90]
					.map((z) => k.segment([left + 2, y + d, z], [left + w - 2, y + d, z], P))
					.join(""),
				{ tone: "faint", free: true },
			),
		);
	}

	out.push(box(-x - w, y, (x + w) * 2, d, h, header, "mid", 0.8));
	out.push(
		k.faceTextSvg(
			front(0, y + d, h + header / 2 + 2.4),
			(experiment.formerTitle ?? experiment.topic).toUpperCase(),
			{
				size: 6.5,
				tone: "mid",
				anchor: "middle",
			},
		),
	);
	out.push(
		D(
			[-x - w + 4, x + w - 4].map((sx) => at(sx, y + d, h + header / 2)),
			{ size: 0.6, tone: "lo" },
		),
	);

	return out.join("");
}

function railAndOperator() {
	// The fly operator's rope rail in the right wing: a rail, one rope line per bar, and a weight on each.
	const { x, y, d } = RAIL;
	const out = [
		box(x - 2, y, 6, d, 0, 30, "mid", 0.4),
		box(x - 3, y - 1, 8, d + 2, 30, 3, "mid", 0.4),
	];
	const ropes = [];

	for (const ry of [y + 6, y + 16, y + 26]) {
		ropes.push(k.segment([x + 1, ry, 33], [x + 1, ry, TOWER - 4], P));
		out.push(S(k.cylinder(x + 1, ry, 2.2, 36, 9, P, 14, 0.4), { tone: "lo" }));
	}

	out.unshift(L(ropes.join(""), { tone: "lo" }));
	out.push(person(OPERATOR.x, OPERATOR.y, "lo"));

	return out.join("");
}

function deskAndManager() {
	// The stage manager's desk on the apron: legs, a top, a script and a desk lamp.
	const { x, y, w, d } = DESK;
	const out = [];

	for (const [lx, ly] of k.corners({ x, y, w, d, r: 0 }, 1.6)) {
		out.push(box(lx - 0.8, ly - 0.8, 1.6, 1.6, 0, 20, "lo", 0.2));
	}

	out.push(box(x, y, w, d, 20, 1.6, "mid", 0.4));
	out.push(box(x + 3, y + 3, 9, 6, 21.6, 1.2, "hi", 0.2));
	out.push(
		L(
			[0, 1, 2]
				.map((i) =>
					k.lineOnTop([x + 4.5, y + 4.4 + i * 1.4], [x + 10.5, y + 4.4 + i * 1.4], 22.8, P),
				)
				.join(""),
			{
				tone: "faint",
				free: true,
			},
		),
	);
	out.push(person(MANAGER.x, MANAGER.y, "hi"));

	return out.join("");
}

function lamp() {
	// The spotlight on its stand: a weighted foot, a pole, a yoke, the barrel with cooling fins on
	// top, and barn doors around the lens, which faces the backdrops.
	const { x, y, z } = LAMP;
	const front = y - 9;
	const fins = [];

	for (let fy = y - 5; fy <= y + 3; fy += 2) {
		fins.push(k.lineOnTop([x - 4, fy], [x + 4, fy], z + 5, P));
	}

	return [
		S(k.cylinder(x, y, 6, 0, 1.6, P, 28, 0.4), { tone: "lo" }),
		box(x - 0.9, y - 0.9, 1.8, 1.8, 1.6, z - 8, "mid", 0.2),
		box(x - 6.4, y - 0.8, 12.8, 1.6, z - 8, 1.6, "mid", 0.2),
		box(x - 6.4, y - 0.8, 1.4, 1.6, z - 6.4, 6, "mid", 0.2),
		box(x + 5, y - 0.8, 1.4, 1.6, z - 6.4, 6, "mid", 0.2),
		S(k.slabOf({ x: x - 4.8, y: front + 1, w: 9.6, d: 13, r: 4.4 }, z - 4.8, 9.6, P, 6, 0.6), {
			tone: "hi",
		}),
		L(fins.join(""), { tone: "lo" }),
		box(x - 6, front, 12, 1, z - 6, 1, "mid", 0.2),
		box(x - 6, front, 12, 1, z + 5, 1, "mid", 0.2),
		box(x - 6, front, 1, 1, z - 5, 10, "mid", 0.2),
		box(x + 5, front, 1, 1, z - 5, 10, "mid", 0.2),
	].join("");
}

function person(x: number, y: number, kit: k.Tone) {
	// A crew member: boots, legs, a shirt in their tone, arms at the sides and a head.
	const out = [
		`<path class="iso-halo" d="${k.haloOf({ x: x - 6, y: y - 4, w: 12, d: 8, r: 4 }, 0, 0.1, P)}" style="filter:blur(3px)"/>`,
	];

	for (const dx of [-2.4, 2.4]) {
		out.push(
			S(k.slabOf({ x: x + dx - 1.6, y: y - 3.4, w: 3.2, d: 5, r: 1.2 }, 0, 1.8, P, 3), {
				tone: "lo",
			}),
		);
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

// The spotlight's beam, from the lamp's lens to the notes backdrop: drawn only while the Effect runs.
const BEAM = k.pathOf(
	[
		at(LAMP.x, LAMP.y - 9, LAMP.z),
		at(DROP.x + 6, BARS.notes + 1.4, DROP.z + DROP.h - 4),
		at(DROP.x + DROP.w - 6, BARS.notes + 1.4, DROP.z + DROP.h - 4),
		at(DROP.x + DROP.w - 6, BARS.notes + 1.4, DROP.z + 2),
		at(DROP.x + 6, BARS.notes + 1.4, DROP.z + 2),
	],
	true,
);

const ART = {
	back: stage() + bar(BARS.spare, SPARE_Z) + railAndOperator(),
	cast: castCloth(),
	notes: notesCloth(),
	front: proscenium() + lamp() + deskAndManager(),
};

const html = (markup: string) => ({ __html: markup });
const along = (by: k.Point3) => {
	const [x, y] = k.axisVector(P, by);

	return `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
};

const FLOWN = along([0, 0, UP]);

// The note and the clock's reading, chalked and shown on the notes backdrop: the page's state.
function stateOn(note: string, seconds: number) {
	const y = BARS.notes + 2;
	const chalk = note
		? k.faceTextSvg(front(BOARD.x + 6, y, DROP.z + BOARD.z + BOARD.h / 2 - 2), note, {
				size: 6.4,
				tone: "hi",
			})
		: "";

	return `<g class="kept">${chalk}${k.faceTextSvg(
		front(CLOCK.x, y, DROP.z + CLOCK.z - 5),
		`${seconds} s`,
		{
			size: 6,
			tone: "hi",
			anchor: "middle",
		},
	)}</g>`;
}

const LIFT_XS = [DROP.x + 14, 0, DROP.x + DROP.w - 14];
const TOP = TOWER - 4; // the underside of the gridiron, where every lift line is tied

/**
 * The lift lines of one bar, from the gridiron down to the bar. Each line is vertical on screen, so
 * flying the bar up is a vertical scale about the line's top: it shortens instead of poking out.
 */
function Lift({ y, z, up }: { y: number; z: number; up: boolean }) {
	const scale = (TOP - z - UP) / (TOP - z);

	return (
		<g>
			{LIFT_XS.map((x) => {
				const [tx, ty] = at(x, y + 1, TOP);

				return (
					<path
						className={`iso-line ${motion}`}
						d={k.segment([x, y + 1, z + 2], [x, y + 1, TOP], P)}
						data-tone="lo"
						key={x}
						style={{
							transform: up ? `scaleY(${scale.toFixed(3)})` : "none",
							transformBox: "view-box",
							transformOrigin: `${tx.toFixed(2)}px ${ty.toFixed(2)}px`,
							transition: `transform ${FLY}ms ${ease}`,
						}}
						vectorEffect="non-scaling-stroke"
					/>
				);
			})}
		</g>
	);
}

// Where each speech bubble points, as a share of the figure.
const pin = (x: number, y: number, z: number): CSSProperties => {
	const [px, py] = k.iso([x, y, z], P);

	return {
		left: `${((px - VIEW.x) / VIEW.w) * 100}%`,
		top: `${((py - VIEW.y) / VIEW.h) * 100}%`,
	};
};

const SAYS = {
	manager: pin(MANAGER.x, MANAGER.y, 44),
	operator: pin(OPERATOR.x, OPERATOR.y, 44),
	clock: pin(CLOCK.x, BARS.notes, DROP.z + CLOCK.z + CLOCK.r + 4),
};
// On a phone, moved just enough that two bubbles of one Step don't overlap.
const PHONE_OPERATOR = { ...SAYS.operator, top: `calc(${SAYS.operator.top} - 16px)` };
// One colour per kind of content, shared with the legend: the page's kept state, and its Effect.
const TINT_CSS = `
.iso{--kept:#00696c;--effect:var(--primary)}
.dark .iso{--kept:#7dd5d7}
.kept{--anatomy-hi:var(--kept);--anatomy-mid:var(--kept)}
.beam{fill:var(--effect);fill-opacity:.22;stroke:none}
.iso .iso-plate{padding:40px 8px 44px}`;

const ease = "cubic-bezier(0.77, 0, 0.175, 1)";
// Transitions, not keyframes: stepping quickly retargets the motion instead of queueing it.
// Important, so it beats the inline `transition` each backdrop sets.
const motion = "motion-reduce:transition-none!";
const fly = (up: boolean): CSSProperties => ({
	transition: `transform ${FLY}ms ${ease}, opacity ${FLY}ms ease`,
	transform: up ? FLOWN : "none",
});

// The tints serve both views, so the wrapper renders them once.
const tints = (
	<style href="anatomy-iso-theatre" precedence="default">
		{k.ISO_CSS + TINT_CSS}
	</style>
);

/** Two views of the same Step and Trace, one at a time: the Analogy (the theatre) and the Technical view (the two routes and the hidden Activity). */
export default function Visualization(props: VisualizationProps) {
	return (
		<div className="iso w-full">
			{tints}
			<ViewSwitch analogy={<Theatre {...props} />} technical={<ActivityTree {...props} />} />
		</div>
	);
}

/**
 * A theatre. The notes backdrop (the page) hangs on stage under its spotlight (its Effect) with a
 * chalk note and a clock (its state). A scene change flies it up out of sight (<Activity> hidden)
 * and its spotlight goes off; it comes back down with the note and the clock reading on it.
 */
function Theatre(props: VisualizationProps) {
	const { stage, away, note, seconds, behind, keptKey, effectKey, scene, readout } = story(props);

	return (
		<figure className="iso flex w-full max-w-[80rem] flex-col items-center gap-6">
			<div className="iso-plate w-full">
				<div aria-hidden="true" className="iso-plate-corners">
					<span className="iso-plate-corner" data-corner="fig">
						Fig 1
					</span>
					<span className="iso-plate-corner" data-corner="title">
						{experiment.formerTitle ?? experiment.topic}
					</span>
					<span className="iso-plate-corner" data-corner="hint">
						← → step the scene changes
					</span>
					<span className="iso-plate-corner" data-corner="readout">
						{readout}
					</span>
				</div>
				<SceneWithPanel rows={behind} stage={stage}>
					<div className="relative">
						<svg
							aria-label={`A theatre stage. ${scene} Now: ${readout}.`}
							className="iso-svg"
							role="img"
							viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
						>
							<g dangerouslySetInnerHTML={html(ART.back)} />
							<Lift up={false} y={BARS.spare} z={SPARE_Z} />
							<Lift up={!away} y={BARS.cast} z={BAR_Z} />
							<g className={motion} style={fly(!away)} dangerouslySetInnerHTML={html(ART.cast)} />
							<Lift up={away} y={BARS.notes} z={BAR_Z} />
							<g
								className={motion}
								style={{ ...fly(away), opacity: away ? 0.55 : 1 }}
								dangerouslySetInnerHTML={html(ART.notes + stateOn(note, seconds))}
							/>
							<path
								className={`beam transition-opacity duration-300 ${motion}`}
								d={BEAM}
								style={{ opacity: away ? 0 : 1 }}
							/>
							<g dangerouslySetInnerHTML={html(ART.front)} />
						</svg>
						{/* Speech bubbles: HTML over the figure, so the words stay readable at any size. */}
						<Say at={SAYS.manager} on={stage === stepAt("shown")}>
							Notes, in! Spotlight on.
						</Say>
						<Say at={SAYS.manager} on={stage === stepAt("typed")}>
							Noted, in chalk.
						</Say>
						<Say at={SAYS.manager} on={stage === stepAt("hidden")}>
							Scene change: cast list, in!
						</Say>
						<Say at={SAYS.operator} phoneAt={PHONE_OPERATOR} on={stage === stepAt("hidden")}>
							Notes going up!
						</Say>
						<Say at={SAYS.manager} on={stage === stepAt("lights-out")}>
							Spotlight off: the clock stops at {seconds} s.
						</Say>
						<Say at={SAYS.operator} phoneAt={PHONE_OPERATOR} on={stage === stepAt("lights-out")}>
							It's still up there, chalk and all.
						</Say>
						<Say at={SAYS.manager} on={stage === stepAt("restored")}>
							Notes, back in!
						</Say>
						<Say at={SAYS.operator} phoneAt={PHONE_OPERATOR} on={stage === stepAt("restored")}>
							Coming down, note intact.
						</Say>
						<Say at={SAYS.clock} on={stage === stepAt("ticked")}>
							{seconds} s, not 1 s: I pick up where I stopped.
						</Say>
					</div>
				</SceneWithPanel>
			</div>
			<figcaption className="iso-legend">
				<span className="iso-keys">
					<Key color="var(--kept)">{keptKey}</Key>
					<Key color="var(--effect)">{effectKey}</Key>
				</span>
				<span className="iso-caption">
					The stage is the browser tab: only one backdrop is in view, and the one flown up keeps
					everything written on it.
				</span>
			</figcaption>
		</figure>
	);
}
