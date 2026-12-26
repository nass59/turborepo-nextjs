"use client";

import type { VisualizationProps } from "@workspace/trace";
import type { CSSProperties } from "react";
import { SceneWithPanel } from "@workspace/design-system/components/behind-the-scene";
import { Key, Say } from "@workspace/design-system/components/scene-text";
import { ViewSwitch } from "@workspace/design-system/components/view-switch";
import * as k from "@workspace/iso-kit";
import experiment from "./experiment";
import { type Heard, ms, stepAt, story } from "./story";
import Swimlane from "./swimlane";

// World units: x across the clearing, y toward the viewer, z up. Built once at module load.
const W = 600;
const H = 330;
// The part of the W × H canvas the scene is drawn in: the frame crops to it so the scene fills the figure.
const VIEW = { x: 100, y: 40, w: 400, h: 284 };
const GROUND = { x: -142, y: -68, w: 204, d: 130, r: 40 };
const FIRE = { x: 0, y: 0 };
const RANGER = { x: 16, y: -40 }; // the ranger, behind the fire, telling the story to the listeners
// AI Gateway: a ridge tent full of stories behind the ranger, its door on the +x end, facing the fire.
const TENT = { x0: -54, x1: -16, y0: -64, y1: -44, h: 22 };
// Firs along the two back edges of the clearing (x = GROUND.x and y = GROUND.y), never in front of anyone.
const TREES = [
	{ x: -128, y: 14, s: 0.9 },
	{ x: -126, y: -22, s: 1.15 },
	{ x: -104, y: -54, s: 1.3 },
	{ x: -72, y: -58, s: 1 },
	{ x: 40, y: -50, s: 1.1 },
];
const LISTENERS = [
	{ x: -34, y: 44 },
	{ x: 26, y: 40 },
];

const P = k.fitProjection([...k.boxCorners(GROUND, -6, 0), [GROUND.x, GROUND.y, 46]], W, H, {
	pad: 4,
	azimuth: 36,
});
const at = (x: number, y: number, z: number) => k.iso([x, y, z], P);
const S = k.solidSvg;
const L = k.lineSvg;
const slab = (plan: k.Plan, z: number, h: number, tone: k.Tone = "mid", bevel = 0.4) =>
	S(k.slabOf(plan, z, h, P, 3, bevel), { tone });
const halo = (x: number, y: number, r: number) =>
	`<path class="iso-halo" d="${k.haloOf({ x: x - r, y: y - r, w: 2 * r, d: 2 * r, r }, 0, 0.1, P)}" style="filter:blur(3px)"/>`;

function ground() {
	const out = [`<path class="iso-halo" d="${k.haloOf(GROUND, -6, 6, P)}"/>`];
	out.push(S(k.slabOf(GROUND, -6, 6, P, 8, 1), { tone: "mid" }));
	out.push(L(k.planOutline(k.insetPlan(GROUND, 8), 0, P, 8), { tone: "faint" }));

	return out.join("");
}

/** A log to sit on, lying along x. */
const seat = (x: number, y: number, w = 26) =>
	slab({ x: x - w / 2, y: y - 3.5, w, d: 7, r: 3 }, 0, 6, "lo", 0.8);

/** The ring of stones and the crossed logs; the flame is drawn on its own so it can glow. */
function hearth() {
	const out: string[] = [];

	for (const [x, y] of k.circleRing(FIRE.x, FIRE.y, 14, 10).slice(0, 10)) {
		out.push(S(k.cylinder(x, y, 2.8, 0, 2.6, P, 14, 0.6), { tone: "mid" }));
	}

	out.push(slab({ x: FIRE.x - 10, y: FIRE.y - 2, w: 20, d: 4, r: 1.8 }, 0.6, 3.4, "lo"));
	out.push(slab({ x: FIRE.x - 2, y: FIRE.y - 10, w: 4, d: 20, r: 1.8 }, 4, 3.4, "lo"));

	return out.join("");
}

const flame = () =>
	[
		S(k.cylinder(FIRE.x, FIRE.y, 6.4, 7.4, 6, P, 24, 1.6), { tone: "hi", lit: true }),
		S(k.cylinder(FIRE.x + 0.6, FIRE.y, 4.4, 13.4, 6, P, 20, 1.4), { tone: "hi", lit: true }),
		S(k.cylinder(FIRE.x + 1, FIRE.y + 0.4, 2.4, 19.4, 6, P, 16, 1), { tone: "hi", lit: true }),
	].join("");

/** A person: shoes, legs, a coat, arms at the sides, a head, and a ranger's hat if asked. */
function person({ x, y }: { x: number; y: number }, hat = false) {
	const out = [halo(x, y, 5)];

	for (const dx of [-2.4, 2.4]) {
		out.push(slab({ x: x + dx - 1.6, y: y - 3.4, w: 3.2, d: 5, r: 1.2 }, 0, 1.8, "lo"));
		out.push(S(k.cylinder(x + dx, y, 1.5, 1.8, 16, P, 14), { tone: "mid", crease: "none" }));
	}

	out.push(
		S(k.slabOf({ x: x - 5.2, y: y - 2.8, w: 10.4, d: 5.6, r: 2.6 }, 17, 15, P, 6, 0.8), {
			tone: "mid",
		}),
	);

	for (const dx of [-6.2, 6.2]) {
		out.push(S(k.cylinder(x + dx, y, 1.3, 19, 12, P, 12), { tone: "mid", crease: "none" }));
	}

	out.push(S(k.cylinder(x, y, 1.4, 32, 1.6, P, 12), { tone: "mid", crease: "none" }));
	out.push(S(k.cylinder(x, y, 3.4, 33.6, 7, P, 28, 1.4), { tone: "hi" }));

	if (hat) {
		out.push(S(k.cylinder(x, y, 6, 40, 0.8, P, 28, 0.3), { tone: "lo" }));
		out.push(S(k.cylinder(x, y, 3, 40.8, 3, P, 20, 0.8), { tone: "lo" }));
	}

	return out.join("");
}

/** A path through projected points, closed. */
const face = (points: k.Point3[]) =>
	k.pathOf(
		points.map((p) => at(...p)),
		true,
	);

/** AI Gateway: a ridge tent full of stories, its door open toward the fire. */
function tent() {
	const { x0, x1, y0, y1, h } = TENT;
	const ym = (y0 + y1) / 2;
	const front = face([
		[x0, y1, 0],
		[x1, y1, 0],
		[x1, ym, h],
		[x0, ym, h],
	]);
	const end = face([
		[x1, y1, 0],
		[x1, y0, 0],
		[x1, ym, h],
	]);
	const door = face([
		[x1, y1 - 4, 0],
		[x1, y0 + 4, 0],
		[x1, ym, h - 7],
	]);
	const outline = face([
		[x0, y1, 0],
		[x1, y1, 0],
		[x1, y0, 0],
		[x1, ym, h],
		[x0, ym, h],
	]);
	// The stories inside: books standing in the doorway, one per model.
	const books = [-3.6, -1.2, 1.2, 3.6]
		.map((dy, i) =>
			slab({ x: x1 - 5, y: ym + dy - 1, w: 3.4, d: 2, r: 0.3 }, 0, 6 + (i % 2) * 1.6, "mid", 0.2),
		)
		.join("");

	return [
		`<path class="iso-halo" d="${k.haloOf({ x: x0, y: y0, w: x1 - x0, d: y1 - y0, r: 2 }, 0, 4, P)}"/>`,
		`<path class="iso-fill" d="${outline}"/>`,
		`<path class="iso-shade" data-shade="1" d="${front}"/>`,
		`<path class="iso-shade" data-shade="3" d="${end}"/>`,
		`<path class="iso-shade" data-shade="0" d="${door}"/>`,
		books,
		L(
			face([
				[x0, ym, h],
				[x1, ym, h],
			]),
			{ tone: "mid" },
		),
		L(door, { tone: "lo" }),
		`<path class="iso-line iso-edge" data-tone="mid" d="${outline}"/>`,
	].join("");
}

/** The tent's wooden sign, on two short posts in front of it. */
function tentSign() {
	const board = { x: TENT.x0 + 6, y: TENT.y1 + 4, w: 28, d: 1.6, r: 0.4 };

	return [
		...[board.x + 3, board.x + board.w - 3].map((x) =>
			S(k.cylinder(x, board.y + 0.8, 1, 0, 13, P, 12), { tone: "lo", crease: "none" }),
		),
		slab(board, 6, 7, "mid", 0.3),
		k.faceTextSvg(
			k.sideMatrix([board.x + board.w / 2, board.y + board.d], 8.2, P, "left"),
			"AI GATEWAY",
			{ size: 3, tone: "lo", anchor: "middle" },
		),
	].join("");
}

/**
 * The convex hull of screen points (monotone chain): a cone's silhouette is the hull of its base and apex.
 * O(n log n) for the sort, then O(n) for each half: every point is pushed and popped at most once.
 * n is 29 per cone (28 base points and the apex), and runs once per cone at module load.
 */
function hull(points: k.Flat[]) {
	const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
	const cross = (o: k.Flat, a: k.Flat, b: k.Flat) =>
		(a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
	const half = (list: k.Flat[]) => {
		const out: k.Flat[] = [];

		for (const p of list) {
			// Safe: the loop only runs while `out` holds at least two points.
			while (out.length >= 2 && cross(out.at(-2)!, out.at(-1)!, p) <= 0) {
				out.pop();
			}

			out.push(p);
		}

		return out.slice(0, -1);
	};

	return [...half(sorted), ...half([...sorted].reverse())];
}

/** One cone: lit on the left, shaded on the right, the way every solid here is. */
function cone(x: number, y: number, r: number, z: number, h: number) {
	const base = k.circleRing(x, y, r, 28).map(([px, py]) => at(px, py, z));
	const apex = at(x, y, z + h);
	const outline = k.pathOf(hull([...base, apex]), true);
	// The shaded half: from the apex down to the front of the base and round its right side.
	const front = at(x, y + r, z);
	const right = base.filter(([px]) => px >= front[0]);
	const shade = k.pathOf(
		[apex, ...hull([front, ...right]).filter(([px]) => px >= front[0] - 0.01)],
		true,
	);

	return [
		`<path class="iso-fill" d="${outline}"/>`,
		`<path class="iso-shade" data-shade="2" d="${shade}"/>`,
		`<path class="iso-line iso-edge" data-tone="mid" d="${outline}"/>`,
	].join("");
}

/** A fir: a short trunk and three cones, each narrower and higher than the one below. */
function fir({ x, y, s }: { x: number; y: number; s: number }) {
	return [
		halo(x, y, 7 * s),
		S(k.cylinder(x, y, 1.4 * s, 0, 5 * s, P, 12), { tone: "lo", crease: "none" }),
		cone(x, y, 9 * s, 4 * s, 16 * s),
		cone(x, y, 7 * s, 12 * s, 14 * s),
		cone(x, y, 4.6 * s, 20 * s, 12 * s),
	].join("");
}

/** The campsite's entrance sign, with the Experiment's short name, on two posts at the front edge. */
function entrance() {
	const board = { x: -118, y: 48, w: 44, d: 2, r: 0.4 };

	return [
		...[board.x + 4, board.x + board.w - 4].map((x) =>
			S(k.cylinder(x, board.y + 1, 1.2, 0, 20, P, 14), { tone: "lo", crease: "none" }),
		),
		slab(board, 12, 8, "mid", 0.3),
		k.faceTextSvg(
			k.sideMatrix([board.x + board.w / 2, board.y + board.d], 14.6, P, "left"),
			(experiment.formerTitle ?? experiment.topic).toUpperCase(),
			{ size: 3.4, tone: "lo", anchor: "middle" },
		),
	].join("");
}

const flow = (points: k.Point3[]) => k.pathOf(points.map((p) => at(...p)));
const [FRONT, BACK] = LISTENERS;
const ART = {
	ground: ground() + halo(FIRE.x, FIRE.y, 22),
	back: TREES.map(fir).join("") + tent() + tentSign(),
	hearth: hearth(),
	flame: flame(),
	ranger: seat(RANGER.x, RANGER.y - 6) + person(RANGER, true),
	entrance: entrance(),
	listeners: LISTENERS.map((l) => seat(l.x, l.y + 6, 18) + person(l)).join(""),
	// The request's path: from the listener, to the ranger, into the tent.
	request: flow([
		[FRONT?.x ?? 0, (FRONT?.y ?? 0) - 6, 22],
		[RANGER.x - 6, RANGER.y + 2, 22],
		[TENT.x1 + 2, (TENT.y0 + TENT.y1) / 2, 10],
	]),
};

const html = (markup: string) => ({ __html: markup });
// Where each speech bubble points, as a share of the figure.
const pin = (x: number, y: number, z: number): CSSProperties => {
	const [px, py] = k.iso([x, y, z], P);

	return {
		left: `${((px - VIEW.x) / VIEW.w) * 100}%`,
		top: `${((py - VIEW.y) / VIEW.h) * 100}%`,
	};
};

const SAYS = {
	listener: pin(FRONT?.x ?? 0, FRONT?.y ?? 0, 46),
	ranger: pin(RANGER.x, RANGER.y, 48),
};
const BACK_LISTENER = pin(BACK?.x ?? 0, BACK?.y ?? 0, 46);
// On a phone, moved just enough that two bubbles of one Step don't overlap.
const PHONE_RANGER = { ...SAYS.ranger, top: `calc(${SAYS.ranger.top} - 16px)` };
const PHONE_LISTENER = { ...SAYS.listener, top: `calc(${SAYS.listener.top} + 8px)` };
// The pause, drawn at the tent's door: three dots while the ranger waits for the first words.
const WAIT_DOTS = [0, 1, 2].map((i) =>
	at(TENT.x1 + 4, (TENT.y0 + TENT.y1) / 2 - 3 + i * 3, TENT.h * 0.7),
);

// One colour per kind of time: a warm one for what the model has written, a quiet one for the wait.
const TINT_CSS = `
.iso{--cf-token:var(--primary);--cf-token-line:color-mix(in oklab,var(--primary) 55%,#000);--cf-wait:color-mix(in oklab,var(--muted-foreground) 45%,transparent)}
.dark .iso{--cf-token-line:var(--primary)}
.cf-fire{--tint:var(--cf-token);--tint-line:var(--cf-token-line);
  --anatomy-paper:color-mix(in oklab,var(--tint) 40%,var(--anatomy-card));--anatomy-face:var(--anatomy-paper);
  --anatomy-top:color-mix(in oklab,var(--tint) 70%,var(--anatomy-card));--anatomy-lit-top:var(--anatomy-top);
  --anatomy-shade-0:color-mix(in oklab,var(--tint) 80%,var(--anatomy-card));--anatomy-shade-1:color-mix(in oklab,var(--tint) 70%,var(--anatomy-card));
  --anatomy-shade-2:color-mix(in oklab,var(--tint) 60%,var(--anatomy-card));--anatomy-shade-3:color-mix(in oklab,var(--tint) 50%,var(--anatomy-card));
  --anatomy-lit-shade:var(--anatomy-shade-1);
  --anatomy-hi:var(--tint-line);--anatomy-mid:var(--tint-line);--anatomy-lo:var(--tint-line);--anatomy-lit:var(--tint-line)}
.cf-flow{stroke:var(--anatomy-mid);stroke-width:1.2;stroke-dasharray:3 4}
.iso .iso-plate{padding:40px 8px 44px}
@keyframes cf-wait{50%{opacity:.35}}`;

// Transitions, not keyframes: stepping quickly retargets the motion instead of queueing it.
// Important, so it beats the inline `transition` each moving part sets.
const motion = "motion-reduce:transition-none!";

// The tints serve both views, so the wrapper renders them once.
const tints = (
	<style href="anatomy-iso-campfire" precedence="default">
		{k.ISO_CSS + TINT_CSS}
	</style>
);

/** Two views of the same Step and Trace, one at a time: the Analogy (the campfire) and the Technical view (a swimlane of the streamed answer). */
export default function Visualization(props: VisualizationProps) {
	return (
		<div className="iso w-full">
			{tints}
			<ViewSwitch analogy={<Campfire {...props} />} technical={<Swimlane {...props} />} />
		</div>
	);
}

/**
 * A campfire at night. A listener asks for a story; the ranger asks the AI Gateway tent, which is full
 * of stories, and tells the story as it comes out, a word or a few at a time. When it ends, the ranger
 * tallies the tokens.
 */
function Campfire(props: VisualizationProps) {
	const s = story(props);

	return (
		<figure className="iso flex w-full max-w-[80rem] flex-col items-center gap-4">
			<div className="iso-plate w-full">
				<div aria-hidden="true" className="iso-plate-corners">
					<span className="iso-plate-corner" data-corner="fig">
						Fig 1
					</span>
					<span className="iso-plate-corner" data-corner="title">
						A story, chunk by chunk
					</span>
					<span className="iso-plate-corner" data-corner="hint">
						← → step the story
					</span>
					<span className="iso-plate-corner" data-corner="readout">
						{s.readout}
					</span>
				</div>
				<SceneWithPanel rows={s.behind} stage={s.stage}>
					<div className="relative">
						<svg
							aria-label={`A campfire. A listener asks for a story; the ranger at the fire asks the AI Gateway tent for one and tells it as it comes. The first chunk of text comes after ${ms(s.firstT)}, then ${s.count} chunks until ${ms(s.lastT)}. Now: ${s.readout}.`}
							className="iso-svg"
							role="img"
							viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
						>
							<g dangerouslySetInnerHTML={html(ART.ground + ART.back + ART.ranger)} />
							<path
								className={`iso-line cf-flow ${motion}`}
								d={ART.request}
								style={{
									opacity: s.stage === stepAt("prompt") ? 1 : 0,
									transition: "opacity 300ms ease",
								}}
							/>
							<g dangerouslySetInnerHTML={html(ART.hearth)} />
							<g
								className={`cf-fire ${motion}`}
								dangerouslySetInnerHTML={html(ART.flame)}
								style={{ opacity: s.quiet ? 0.45 : 1, transition: "opacity 400ms ease" }}
							/>
							<g dangerouslySetInnerHTML={html(ART.listeners + ART.entrance)} />
							<g
								aria-hidden
								className={motion}
								style={{ opacity: s.waiting ? 1 : 0, transition: "opacity 300ms ease" }}
							>
								{WAIT_DOTS.map(([x, y], i) => (
									<circle
										// Important, so it beats the inline `animation`.
										className="motion-reduce:animate-none!"
										cx={x}
										cy={y}
										fill="var(--cf-wait)"
										key={`${x}-${y}`}
										r={1.4}
										style={{ animation: `cf-wait 1.2s ease-in-out ${i * 200}ms infinite` }}
									/>
								))}
							</g>
						</svg>
						{/* Speech bubbles: HTML over the figure, so the words stay readable at any size. */}
						<Say at={SAYS.listener} phoneAt={PHONE_LISTENER} on={s.stage === stepAt("prompt")}>
							Tell us a story about {s.subject}!
						</Say>
						<Say at={SAYS.ranger} phoneAt={PHONE_RANGER} on={s.stage === stepAt("prompt")}>
							I'll grab a book from the tent:{" "}
							<span className="whitespace-nowrap">“{s.model}”.</span>
						</Say>
						<Say at={SAYS.ranger} phoneAt={PHONE_RANGER} on={s.stage === stepAt("first-token")}>
							“{s.firstChunk}…”
						</Say>
						<Say at={BACK_LISTENER} on={s.stage === stepAt("chunks")}>
							We hear the story as it's told!
						</Say>
						<Say at={SAYS.ranger} phoneAt={PHONE_RANGER} on={s.stage === stepAt("ends")}>
							…and that's the end.
						</Say>
						<Say at={SAYS.ranger} phoneAt={PHONE_RANGER} on={s.stage === stepAt("tally")}>
							Noted in the camp's tally.
						</Say>
					</div>
				</SceneWithPanel>
			</div>
			<Transcript heard={s.heard} firstT={s.firstT} lastT={s.lastT} stage={s.stage} />
			<figcaption className="iso-legend">
				<span className="iso-keys">
					<Key color="var(--cf-wait)">The pause before the first chunk: {ms(s.firstT)}</Key>
					<Key color="var(--cf-token)">
						Chunks of text, one chip each: {s.count}, the last at {ms(s.lastT)}
					</Key>
				</span>
				<span className="iso-caption">
					A chunk holds one token or a few. A token is a word or a piece of one.
				</span>
			</figcaption>
		</figure>
	);
}

/**
 * What the listener has heard so far: each chunk as a chip, in the order it arrived, over a bar of
 * the Run's time: the pause, then the stream. On the "chunk after chunk" Step the chips play back at
 * their recorded pace.
 */
function Transcript({
	heard,
	firstT,
	lastT,
	stage,
}: {
	heard: Heard[];
	firstT: number;
	lastT: number;
	stage: number;
}) {
	const shown = heard.filter((h) => h.shown).length;
	const share = (t: number) => `${(t / Math.max(lastT, 1)) * 100}%`;

	return (
		<div className="w-full rounded-xl border bg-card px-3 py-2 text-left shadow-sm">
			<p className="mb-2 font-mono text-muted-foreground text-xs">
				Heard so far · {shown} of {heard.length} chunks
			</p>
			<div aria-hidden className="mb-2 flex h-1.5 overflow-hidden rounded-full bg-secondary">
				<span
					className={`h-full transition-opacity duration-300 ${motion}`}
					style={{
						width: share(firstT),
						background: "var(--cf-wait)",
						opacity: stage >= stepAt("first-token") ? 1 : 0,
					}}
				/>
				<span
					className={`h-full transition-opacity duration-300 ${motion}`}
					style={{
						width: share(lastT - firstT),
						background: "var(--cf-token)",
						opacity: stage >= stepAt("chunks") ? 1 : 0,
					}}
				/>
			</div>
			<p className="min-h-14 whitespace-pre-wrap text-sm leading-7">
				{shown === 0 ? (
					<span className="text-muted-foreground">
						Nothing yet: the model hasn't written anything.
					</span>
				) : null}
				{heard.map((h, i) => (
					<span
						className={`rounded-sm transition-opacity duration-150 ${motion} ${i % 2 ? "bg-primary/45" : "bg-primary/20"}`}
						key={`${i}-${h.t}`}
						style={{ opacity: h.shown ? 1 : 0, transitionDelay: `${h.shown ? h.delay : 0}ms` }}
					>
						{h.text}
					</span>
				))}
			</p>
		</div>
	);
}
