"use client";

import type { VisualizationProps } from "@workspace/trace";
import type { CSSProperties, ReactNode } from "react";
import { SceneWithPanel } from "@workspace/design-system/components/behind-the-scene";
import { Key } from "@workspace/design-system/components/scene-text";
import { ViewSwitch } from "@workspace/design-system/components/view-switch";
import * as k from "@workspace/iso-kit";
import experiment from "./experiment";
import { KICK, ms, stepAt, story } from "./story";
import Swimlane from "./swimlane";

// World units: x along the pitch, y toward the viewer, z up. Built once at module load.
const W = 600;
const H = 330;
// The part of the W × H canvas the scene is drawn in: the frame crops to it so the scene fills the figure.
const VIEW = { x: 16, y: -14, w: 568, h: 346 };
const FLOOR = { x: -156, y: -78, w: 256, d: 124, r: 6 };
const BOARDS_H = 7; // the advertising boards around the pitch
const BACK = FLOOR.y + 3; // the front face of the back boards
const GOAL = { x: -132, w: 52, y: -60, d: 12, h: 22 }; // the goal mouth on the line y, its net d deep
const SPOT = { x: GOAL.x + GOAL.w / 2, y: -32 };
const NET_SPOT = { x: SPOT.x + 6, y: GOAL.y - 7 }; // where the ball lands in the net
const STRIKER = { x: SPOT.x - 4, y: -18 };
const REFEREE = { x: 34, y: 22 };
const SCREEN = { x: 46, y: 12 }; // the replay screen on its stand, beside the referee
const BOARD = { x: 2, y: BACK, w: 80, d: 2, r: 0.5 }; // the scoreboard over the back boards
const BOARD_Z = 22;
const BOARD_H = 26;
const BALL_R = 2.2;

const P = k.fitProjection(
	[
		...k.boxCorners(FLOOR, -6, 0),
		[BOARD.x, BOARD.y, BOARD_Z + BOARD_H],
		[BOARD.x + BOARD.w, BOARD.y, BOARD_Z + BOARD_H],
	],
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

function pitch() {
	const out = [`<path class="iso-halo" d="${k.haloOf(FLOOR, -6, 6, P)}"/>`];
	out.push(S(k.slabOf(FLOOR, -6, 6, P, 6, 1), { tone: "mid" }));
	// Mown stripes across the grass, then the pitch markings: the goal line, the box and the spot.
	const stripes = [];

	for (let x = FLOOR.x + 20; x < FLOOR.x + FLOOR.w; x += 20) {
		stripes.push(k.lineOnTop([x, BACK], [x, FLOOR.y + FLOOR.d], 0, P));
	}

	out.push(L(stripes.join(""), { tone: "faint" }));
	const lines = [
		k.lineOnTop([FLOOR.x + 6, GOAL.y], [FLOOR.x + FLOOR.w - 6, GOAL.y], 0, P),
		k.lineOnTop([GOAL.x - 16, GOAL.y], [GOAL.x - 16, -14], 0, P),
		k.lineOnTop([GOAL.x - 16, -14], [GOAL.x + GOAL.w + 16, -14], 0, P),
		k.lineOnTop([GOAL.x + GOAL.w + 16, -14], [GOAL.x + GOAL.w + 16, GOAL.y], 0, P),
		k.lineOnTop([GOAL.x - 4, GOAL.y], [GOAL.x - 4, -48], 0, P),
		k.lineOnTop([GOAL.x - 4, -48], [GOAL.x + GOAL.w + 4, -48], 0, P),
		k.lineOnTop([GOAL.x + GOAL.w + 4, -48], [GOAL.x + GOAL.w + 4, GOAL.y], 0, P),
		k.lineOnTop([FLOOR.x + 6, 30], [FLOOR.x + FLOOR.w - 6, 30], 0, P),
	];
	out.push(L(lines.join(""), { tone: "lo" }));
	out.push(D([at(SPOT.x, SPOT.y, 0)], { size: 0.8 }));
	// The advertising boards along the back and the left of the pitch.
	out.push(box(FLOOR.x, FLOOR.y, FLOOR.w, 3, 0, BOARDS_H, "mid", 0.4));
	out.push(box(FLOOR.x, BACK, 3, FLOOR.d - 3, 0, BOARDS_H, "mid", 0.4));
	const ads = [];

	for (let x = FLOOR.x + 12; x < FLOOR.x + FLOOR.w - 12; x += 36) {
		ads.push(k.segment([x, BACK, 3.5], [x + 22, BACK, 3.5], P));
	}

	out.push(L(ads.join(""), { tone: "lo", free: true }));

	return out.join("");
}

function scoreboard() {
	// The scoreboard on two posts behind the boards: a frame, a dark screen and the team names.
	const out = [];

	for (const x of [BOARD.x + 12, BOARD.x + BOARD.w - 14]) {
		out.push(box(x, FLOOR.y, 2.4, 2.4, 0, BOARD_Z, "mid", 0.3));
	}

	out.push(S(k.slabOf(BOARD, BOARD_Z, BOARD_H, P, 3, 0.5), { tone: "mid" }));
	const face = BOARD.y + BOARD.d;
	out.push(
		S(
			k.slabOf({ x: BOARD.x + 3, y: face, w: BOARD.w - 6, d: 0.4, r: 0.3 }, BOARD_Z + 3, 20, P, 2),
			{ tone: "lo", crease: "none" },
		),
	);
	out.push(
		k.faceTextSvg(k.sideMatrix([BOARD.x + 22, face + 0.4], BOARD_Z + 18, P, "left"), "HOME", {
			size: 4,
			tone: "hi",
			anchor: "middle",
		}),
	);
	out.push(
		k.faceTextSvg(k.sideMatrix([BOARD.x + 58, face + 0.4], BOARD_Z + 18, P, "left"), "AWAY", {
			size: 4,
			tone: "hi",
			anchor: "middle",
		}),
	);
	out.push(
		k.faceTextSvg(k.sideMatrix([BOARD.x + 40, face + 0.4], BOARD_Z + 8, P, "left"), "–", {
			size: 8,
			tone: "hi",
			anchor: "middle",
		}),
	);
	out.push(
		k.faceTextSvg(k.sideMatrix([BOARD.x + 58, face + 0.4], BOARD_Z + 7, P, "left"), "0", {
			size: 10,
			tone: "hi",
			anchor: "middle",
		}),
	);

	return out.join("");
}

// The home score: the guess in one colour, the official score in another.
const homeScore = (score: string, guess: boolean) =>
	`<g class="${guess ? "score-guess" : "score-official"}">${k.faceTextSvg(
		k.sideMatrix([BOARD.x + 22, BOARD.y + BOARD.d + 0.4], BOARD_Z + 7, P, "left"),
		score,
		{ size: 10, tone: "hi", anchor: "middle" },
	)}</g>`;

function goalFrame(part: "back" | "front") {
	// The goal: the net behind the line first, then the posts and crossbar in front of the ball.
	const { x, w, y, d, h } = GOAL;
	const out = [];

	if (part === "back") {
		const net = [];

		for (let nx = x; nx <= x + w; nx += 4) {
			net.push(k.segment([nx, y - d, 0], [nx, y - d, h - 4], P));
			net.push(k.segment([nx, y - d, h - 4], [nx, y, h], P));
		}

		for (let z = 4; z < h - 4; z += 4) {
			net.push(k.segment([x, y - d, z], [x + w, y - d, z], P));
		}

		out.push(L(net.join(""), { tone: "faint", free: true }));
		out.push(box(x - 1, y - d, 1.6, 1.6, 0, h - 4, "mid", 0.2));
		out.push(box(x + w - 0.6, y - d, 1.6, 1.6, 0, h - 4, "mid", 0.2));

		return out.join("");
	}

	out.push(box(x - 2, y - 1, 2.2, 2.2, 0, h, "hi", 0.3));
	out.push(box(x + w - 0.2, y - 1, 2.2, 2.2, 0, h, "hi", 0.3));
	out.push(box(x - 2, y - 1, w + 4.2, 2.2, h, 2.2, "hi", 0.3));

	return out.join("");
}

function ball() {
	// The match ball: a rounded drum with a panel seam, lit from above.
	const { x, y } = SPOT;

	return [
		`<path class="iso-halo" d="${k.haloOf({ x: x - BALL_R, y: y - BALL_R, w: BALL_R * 2, d: BALL_R * 2, r: BALL_R }, 0, 0.1, P)}" style="filter:blur(1px)"/>`,
		S(k.cylinder(x, y, BALL_R, 0, BALL_R * 2, P, 24, BALL_R * 0.9), { tone: "hi" }),
		L(k.sideArc(x, y, BALL_R, BALL_R, P, 16), { tone: "faint" }),
	].join("");
}

function person(x: number, y: number, kit: k.Tone) {
	// A player or the referee: boots, legs, a shirt in the kit's tone, arms at the sides and a head.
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

function screen() {
	// The replay screen pitch-side: a stand, a monitor and a little play mark on its face.
	const { x, y } = SCREEN;
	const out = [
		S(k.cylinder(x, y, 4, 0, 1.4, P, 24, 0.3), { tone: "mid" }),
		box(x - 0.8, y - 0.8, 1.6, 1.6, 1.4, 18, "mid", 0.2),
		S(k.slabOf({ x: x - 9, y: y - 1, w: 18, d: 2.4, r: 0.4 }, 19, 12, P, 3, 0.4), { tone: "mid" }),
		S(k.slabOf({ x: x - 8, y: y + 1.4, w: 16, d: 0.3, r: 0.2 }, 20, 10, P, 2), {
			tone: "lo",
			crease: "none",
		}),
	];
	out.push(
		k.faceTextSvg(k.sideMatrix([x, y + 1.8], 27, P, "left"), "REPLAY", {
			size: 2.6,
			tone: "hi",
			anchor: "middle",
		}),
	);

	return out.join("");
}

const ART = {
	pitch: pitch() + scoreboard() + goalFrame("back"),
	front: goalFrame("front"),
	ball: ball(),
	striker: person(STRIKER.x, STRIKER.y, "hi"),
	referee: screen() + person(REFEREE.x, REFEREE.y, "lo"),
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
	striker: pin(STRIKER.x, STRIKER.y, 44),
	referee: pin(REFEREE.x, REFEREE.y, 44),
	board: pin(BOARD.x + BOARD.w / 2, BOARD.y, BOARD_Z + BOARD_H + 4),
};
// One colour per kind of content, shared with the legend: the board's guess, and the official score.
const TINT_CSS = `
.iso{--score-official:#00696c;--score-guess:var(--primary);--score-guess-line:color-mix(in oklab,var(--primary) 55%,#000)}
.dark .iso{--score-official:#7dd5d7;--score-guess-line:var(--primary)}
.score-official{--tint:var(--score-official);--tint-line:var(--score-official)}
.score-guess{--tint:var(--score-guess);--tint-line:var(--score-guess-line)}
.score-official,.score-guess{--anatomy-hi:var(--tint);--anatomy-mid:var(--tint-line)}
.iso .iso-plate{padding:40px 8px 44px}`;

const ease = "cubic-bezier(0.77, 0, 0.175, 1)";
// Transitions, not keyframes: stepping quickly retargets the motion instead of queueing it.
// Important, so it beats the inline `transition` the ball sets.
const motion = "motion-reduce:transition-none!";
const glide = (duration: number): CSSProperties => ({
	transition: `transform ${duration}ms ${ease}, opacity 300ms ease`,
});

// The tints serve both views, so the wrapper renders them once.
const tints = (
	<style href="anatomy-iso-pitch" precedence="default">
		{k.ISO_CSS + TINT_CSS}
	</style>
);

/** Two views of the same Step and Trace, one at a time: the Analogy (the match) and the Technical view (the page against the Server Action). */
export default function Visualization(props: VisualizationProps) {
	return (
		<div className="iso w-full">
			{tints}
			<ViewSwitch analogy={<Pitch {...props} />} technical={<Swimlane {...props} />} />
		</div>
	);
}

/**
 * A football pitch. The striker scores and the scoreboard puts the goal up at once (the optimistic
 * state) while the referee watches the replay (the Server Action). A good goal stays up; an offside
 * one comes down, and the board shows the official score again (the real state).
 */
function Pitch(props: VisualizationProps) {
	const {
		stage,
		score,
		guess,
		inNet,
		goalCall,
		offsideCall,
		shownT,
		confirmedT,
		rolledBackT,
		behind,
		readout,
	} = story(props);
	const checking = stage === stepAt("shown") || stage === stepAt("offside");

	return (
		<figure className="iso flex w-full max-w-[80rem] flex-col items-center gap-6">
			<div className="iso-plate w-full">
				<div aria-hidden="true" className="iso-plate-corners">
					<span className="iso-plate-corner" data-corner="fig">
						Fig 1
					</span>
					<span className="iso-plate-corner" data-corner="title">
						{experiment.title}
					</span>
					<span className="iso-plate-corner" data-corner="hint">
						← → step the match
					</span>
					<span className="iso-plate-corner" data-corner="readout">
						{readout}
					</span>
				</div>
				<SceneWithPanel rows={behind} stage={stage}>
					<div className="relative">
						<svg
							aria-label={`A football pitch. The striker scores and the board shows the goal at ${ms(shownT)}. The referee confirms it at ${ms(confirmedT)}. A second goal goes up the same way, then is called offside and comes down at ${ms(rolledBackT)}. Now: ${readout}.`}
							className="iso-svg"
							role="img"
							viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
						>
							<g dangerouslySetInnerHTML={html(ART.pitch + homeScore(score, guess))} />
							<g
								className={motion}
								style={{
									...glide(KICK),
									transform: along(
										inNet ? [NET_SPOT.x - SPOT.x, NET_SPOT.y - SPOT.y, 0] : [0, 0, 0],
									),
								}}
								dangerouslySetInnerHTML={html(ART.ball)}
							/>
							<g dangerouslySetInnerHTML={html(ART.front + ART.striker + ART.referee)} />
						</svg>
						{/* Speech bubbles: HTML over the figure, so the words stay readable at any size. */}
						<Say at={SAYS.striker} on={stage === stepAt("shot")}>
							Here goes!
						</Say>
						<Say at={SAYS.board} delay={KICK} on={checking}>
							<b className="rounded bg-primary/40 px-1">GOAL!</b> {score}–0
						</Say>
						<Say at={SAYS.referee} on={checking}>
							Hold on, I'm watching the replay…
						</Say>
						<Say at={SAYS.referee} on={stage === stepAt("confirmed")}>
							<b className="text-[var(--score-official)]">{goalCall}</b> It stands.
						</Say>
						<Say at={SAYS.striker} on={stage === stepAt("offside")}>
							Another one!
						</Say>
						<Say at={SAYS.referee} on={stage === stepAt("rolled-back")}>
							<b className="text-[var(--score-official)]">{offsideCall}</b>
						</Say>
						<Say at={SAYS.striker} delay={300} on={stage === stepAt("rolled-back")}>
							Oh no…
						</Say>
					</div>
				</SceneWithPanel>
			</div>
			<figcaption className="iso-legend">
				<span className="iso-keys">
					<Key color="var(--score-guess)">
						Optimistic state: the board's guess, up at {ms(shownT)}
					</Key>
					<Key color="var(--score-official)">
						Real state: the official score, after the call at {ms(confirmedT)}
					</Key>
				</span>
				<span className="iso-caption">
					The board is the visitor's screen: it shows each goal at once, and the official score
					again once the referee has called it.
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
