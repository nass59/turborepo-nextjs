"use client";

import type { VisualizationProps } from "@workspace/trace";
import type { CSSProperties, ReactNode } from "react";
import { SceneWithPanel } from "@workspace/design-system/components/behind-the-scene";
import * as k from "@workspace/iso-kit";
import experiment from "./experiment";
import { type Heard, ms, story } from "./story";

// World units: x across the clearing, y toward the viewer, z up. Built once at module load.
const W = 600;
const H = 330;
// The part of the W × H canvas the scene is drawn in: the frame crops to it so the scene fills the figure.
const VIEW = { x: 100, y: 40, w: 400, h: 284 };
const GROUND = { x: -142, y: -68, w: 204, d: 130, r: 40 };
const FIRE = { x: 0, y: 0 };
const TELLER = { x: 12, y: -46 }; // the storyteller, behind the fire
const RANGER = { x: -38, y: -6 }; // the ranger, seated at the fire with the listeners, facing it
const POST = { x: -100, y: -34 }; // the AI Gateway signpost, behind the ranger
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

/** The storyteller: a robot, like every machine on this site. Base, torso, head with a visor. */
function storyteller() {
	const { x, y } = TELLER;

	return [
		halo(x, y, 6),
		S(k.cylinder(x, y, 6, 0, 3, P, 32, 0.6), { tone: "mid" }),
		S(k.cylinder(x, y, 2, 3, 8, P, 18), { tone: "mid", crease: "none" }),
		S(k.cylinder(x, y, 5, 11, 18, P, 32, 0.8), { tone: "hi" }),
		L(k.sideArc(x, y, 5, 20, P, 20), { tone: "faint" }),
		S(k.cylinder(x, y, 1.6, 29, 2, P, 14), { tone: "mid", crease: "none" }),
		S(k.cylinder(x, y, 4.2, 31, 8, P, 28, 1.2), { tone: "hi" }),
		L(k.sideArc(x, y, 4.2, 35.5, P, 16), { tone: "lit" }),
	].join("");
}

/**
 * A person: shoes, legs, a coat, arms at the sides, a head, and a ranger's hat if asked.
 * `facing` is the axis they look along: "y" for the listeners in front of the fire, "x" for the ranger beside it.
 */
function person({ x, y }: { x: number; y: number }, hat = false, facing: "x" | "y" = "y") {
	// Offsets across the body (feet, arms) run along the other axis.
	const side = (d: number) => (facing === "y" ? { x: x + d, y } : { x, y: y + d });
	const box = (w: number, d: number) => (facing === "y" ? { w, d } : { w: d, d: w });
	const out = [halo(x, y, 5)];

	for (const d of [-2.4, 2.4]) {
		const foot = side(d);
		const { w, d: depth } = box(3.2, 5);
		out.push(slab({ x: foot.x - w / 2, y: foot.y - depth / 2, w, d: depth, r: 1.2 }, 0, 1.8, "lo"));
		out.push(S(k.cylinder(foot.x, foot.y, 1.5, 1.8, 16, P, 14), { tone: "mid", crease: "none" }));
	}

	const coat = box(10.4, 5.6);
	out.push(
		S(
			k.slabOf(
				{ x: x - coat.w / 2, y: y - coat.d / 2, w: coat.w, d: coat.d, r: 2.6 },
				17,
				15,
				P,
				6,
				0.8,
			),
			{ tone: "mid" },
		),
	);

	for (const d of [-6.2, 6.2]) {
		const arm = side(d);
		out.push(S(k.cylinder(arm.x, arm.y, 1.3, 19, 12, P, 12), { tone: "mid", crease: "none" }));
	}

	out.push(S(k.cylinder(x, y, 1.4, 32, 1.6, P, 12), { tone: "mid", crease: "none" }));
	out.push(S(k.cylinder(x, y, 3.4, 33.6, 7, P, 28, 1.4), { tone: "hi" }));

	if (hat) {
		out.push(S(k.cylinder(x, y, 6, 40, 0.8, P, 28, 0.3), { tone: "lo" }));
		out.push(S(k.cylinder(x, y, 3, 40.8, 3, P, 20, 0.8), { tone: "lo" }));
	}

	return out.join("");
}

/** The ranger's signpost: AI Gateway, the one way in to every storyteller. */
function signpost() {
	const board = { x: POST.x - 14, y: POST.y + 1, w: 28, d: 2, r: 0.4 };

	return [
		S(k.cylinder(POST.x, POST.y + 2, 1.4, 0, 30, P, 14), { tone: "lo", crease: "none" }),
		slab(board, 24, 10, "mid", 0.3),
		k.faceTextSvg(k.sideMatrix([POST.x, board.y + board.d], 27.4, P, "left"), "AI GATEWAY", {
			size: 3.2,
			tone: "lo",
			anchor: "middle",
		}),
	].join("");
}

/** The campsite's entrance sign, with the Experiment's title, on two posts at the front edge. */
function entrance() {
	const board = { x: -118, y: 48, w: 44, d: 2, r: 0.4 };

	return [
		...[board.x + 4, board.x + board.w - 4].map((x) =>
			S(k.cylinder(x, board.y + 1, 1.2, 0, 20, P, 14), { tone: "lo", crease: "none" }),
		),
		slab(board, 12, 8, "mid", 0.3),
		k.faceTextSvg(
			k.sideMatrix([board.x + board.w / 2, board.y + board.d], 14.6, P, "left"),
			experiment.title.toUpperCase(),
			{ size: 3.4, tone: "lo", anchor: "middle" },
		),
	].join("");
}

const flow = (points: k.Point3[]) => k.pathOf(points.map((p) => at(...p)));
const [FRONT, BACK] = LISTENERS;
const ART = {
	ground: ground() + halo(FIRE.x, FIRE.y, 22),
	back: signpost() + seat(TELLER.x, TELLER.y - 6) + storyteller(),
	hearth: hearth(),
	flame: flame(),
	// The ranger's log lies along y, behind them, so they face the fire across x.
	ranger:
		slab({ x: RANGER.x - 9.5, y: RANGER.y - 9, w: 7, d: 18, r: 3 }, 0, 6, "lo", 0.8) +
		person(RANGER, true, "x"),
	entrance: entrance(),
	listeners: LISTENERS.map((l) => seat(l.x, l.y + 6, 18) + person(l)).join(""),
	// The request's path: from the listener, through the ranger, round the fire to the storyteller.
	request: flow([
		[FRONT?.x ?? 0, (FRONT?.y ?? 0) - 6, 22],
		[RANGER.x + 6, RANGER.y + 2, 22],
		[TELLER.x - 10, TELLER.y + 4, 22],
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
	teller: pin(TELLER.x, TELLER.y, 44),
};
const BACK_LISTENER = pin(BACK?.x ?? 0, BACK?.y ?? 0, 46);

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
.iso .iso-plate{padding:40px 8px 44px}`;

// Transitions, not keyframes: stepping quickly retargets the motion instead of queueing it.
const motion = "motion-reduce:transition-none";

/**
 * A campfire. A listener asks for a story; the ranger by the AI Gateway signpost carries the request
 * to the storyteller. After a pause the storyteller speaks, a word or a few at a time, and the listeners
 * hear each chunk as it is said. When the story ends, the ranger tallies the tokens.
 */
export default function Campfire(props: VisualizationProps) {
	const s = story(props);

	return (
		<figure className="iso flex w-full max-w-[80rem] flex-col items-center gap-4">
			<style href="anatomy-iso-campfire" precedence="default">
				{k.ISO_CSS + TINT_CSS}
			</style>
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
							aria-label={`A campfire. A listener asks for a story; the ranger at the AI Gateway signpost carries the request to the storyteller. The first chunk of text comes after ${ms(s.firstT)}, then ${s.count} chunks until ${ms(s.lastT)}. Now: ${s.readout}.`}
							className="iso-svg"
							role="img"
							viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
						>
							<g dangerouslySetInnerHTML={html(ART.ground + ART.back)} />
							<path
								className={`iso-line cf-flow ${motion}`}
								d={ART.request}
								style={{ opacity: s.stage === 0 ? 1 : 0, transition: "opacity 300ms ease" }}
							/>
							<g dangerouslySetInnerHTML={html(ART.hearth)} />
							<g
								className={`cf-fire ${motion}`}
								dangerouslySetInnerHTML={html(ART.flame)}
								style={{ opacity: s.quiet ? 0.45 : 1, transition: "opacity 400ms ease" }}
							/>
							<g dangerouslySetInnerHTML={html(ART.ranger + ART.listeners + ART.entrance)} />
						</svg>
						{/* Speech bubbles: HTML over the figure, so the words stay readable at any size. */}
						<Say at={SAYS.listener} on={s.stage === 0}>
							Tell us a story about a lighthouse keeper!
						</Say>
						<Say at={SAYS.ranger} on={s.stage === 0}>
							I'll pass it on to the storyteller.
						</Say>
						<Say at={SAYS.teller} on={s.stage === 1}>
							“{s.firstChunk}…”
						</Say>
						<Say at={BACK_LISTENER} on={s.stage === 2}>
							We hear the story as it's told!
						</Say>
						<Say at={SAYS.teller} on={s.stage === 3}>
							…and that's the end.
						</Say>
						<Say at={SAYS.ranger} on={s.stage === 4}>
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
						opacity: stage >= 1 ? 1 : 0,
					}}
				/>
				<span
					className={`h-full transition-opacity duration-300 ${motion}`}
					style={{
						width: share(lastT - firstT),
						background: "var(--cf-token)",
						opacity: stage >= 2 ? 1 : 0,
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

/** One legend entry: a swatch in the scene's colour, then what that colour stands for. */
function Key({ color, children }: { color: string; children: ReactNode }) {
	return (
		<span className="iso-key">
			<span aria-hidden className="size-2.5 shrink-0 rounded-sm" style={{ background: color }} />
			<span>{children}</span>
		</span>
	);
}

function Say({ at, on, children }: { at: CSSProperties; on: boolean; children: ReactNode }) {
	return (
		<p
			className="-translate-x-1/2 -translate-y-full pointer-events-none absolute max-w-[18rem] rounded-lg border bg-card px-2 py-1 text-center text-foreground text-xs shadow-md transition-opacity duration-300 motion-reduce:transition-none"
			style={{ ...at, opacity: on ? 1 : 0, transitionDelay: `${on ? 150 : 0}ms` }}
		>
			{children}
		</p>
	);
}
