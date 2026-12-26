"use client";

import type { VisualizationProps } from "@workspace/trace";
import type { CSSProperties } from "react";
import { SceneWithPanel } from "@workspace/design-system/components/behind-the-scene";
import { Key, Say } from "@workspace/design-system/components/scene-text";
import { ViewSwitch } from "@workspace/design-system/components/view-switch";
import * as k from "@workspace/iso-kit";
import experiment from "./experiment";
import { dollars, ms, type Product, stepAt, story } from "./story";
import RouteCompare from "./route-compare";

// World units: x along the kitchen, y toward the viewer, z up. Built once at module load.
const W = 600;
const H = 330;
// The part of the W × H canvas the scene is drawn in: the frame crops to it so the scene fills the figure.
const VIEW = { x: 75, y: 0, w: 450, h: 330 };
const FLOOR = { x: -170, y: -70, w: 350, d: 112, r: 6 };
const WALL_H = 48;
const TOP_Z = 24; // stove, grill and pass tops
const STOVE = { x: -160, y: -64, w: 58, d: 22, r: 1 };
const GRILL = { x: 88, y: -64, w: 58, d: 22, r: 1 };
const PASS = { x: -44, y: 10, w: 84, d: 14, r: 1.2 };
const HEAD_COOK = { x: -86, y: -22 };
const GRILL_COOK = { x: 150, y: -8 };
const BURNERS: k.Plane[] = [
	[STOVE.x + 13, STOVE.y + 7],
	[STOVE.x + 45, STOVE.y + 7],
	[STOVE.x + 13, STOVE.y + 16],
	[STOVE.x + 45, STOVE.y + 16],
];
// The two plates on the pass: route.ts's on the left, route.go's on the right.
const PLATES = { ts: { x: PASS.x + 21, y: PASS.y + 7 }, go: { x: PASS.x + 63, y: PASS.y + 7 } };
// Each station's gas meter on the back wall: one full turn of the needle is METER_TURN_MS of CPU.
const METERS = { stove: { x: -40, z: 33 }, grill: { x: 64, z: 33 } };
const METER_R = 12;
const METER_TURN_MS = 3000;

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
const front = (plan: k.Plan, z: number) =>
	k.sideMatrix([plan.x + plan.w / 2, plan.y + plan.d], z, P, "left");

function room() {
	const out = [`<path class="iso-halo" d="${k.haloOf(FLOOR, -6, 6, P)}"/>`];
	out.push(S(k.slabOf(FLOOR, -6, 6, P, 6, 1), { tone: "mid" }));
	const tiles = [];

	// Kitchen tiles, smaller than a workshop's.
	for (let x = FLOOR.x + 14; x < FLOOR.x + FLOOR.w; x += 14) {
		tiles.push(k.lineOnTop([x, FLOOR.y + 4], [x, FLOOR.y + FLOOR.d], 0, P));
	}

	for (let y = FLOOR.y + 18; y < FLOOR.y + FLOOR.d; y += 14) {
		tiles.push(k.lineOnTop([FLOOR.x + 4, y], [FLOOR.x + FLOOR.w, y], 0, P));
	}

	out.push(L(tiles.join(""), { tone: "faint" }));
	out.push(slab({ x: FLOOR.x, y: FLOOR.y, w: FLOOR.w, d: 4, r: 0.8 }, 0, WALL_H, "mid", 0.6));
	out.push(
		slab({ x: FLOOR.x, y: FLOOR.y + 4, w: 4, d: FLOOR.d - 4, r: 0.8 }, 0, WALL_H, "mid", 0.6),
	);
	// A tiled splashback behind both stations: a rule line along the back wall.
	out.push(
		L(k.segment([FLOOR.x + 4, FLOOR.y + 4, 30], [FLOOR.x + FLOOR.w, FLOOR.y + 4, 30], P), {
			tone: "faint",
		}),
	);
	// The Experiment's short name, painted on the floor in front of the pass, like a kitchen floor marking.
	out.push(
		k.faceTextSvg(
			k.topMatrix([-2, 34], 0.1, P),
			(experiment.formerTitle ?? experiment.topic).toUpperCase(),
			{
				size: 7,
				tone: "lo",
				anchor: "middle",
			},
		),
	);
	// A low partition: the main kitchen on the left, the grill station on the right.
	out.push(slab({ x: 52, y: FLOOR.y + 4, w: 3, d: 64, r: 0.6 }, 0, 18, "mid", 0.4));

	return out.join("");
}

/** A recipe card pinned to the back wall, naming the file it stands for. */
function recipe(x: number, name: string) {
	const plan = { x, y: FLOOR.y + 4, w: 22, d: 0.6, r: 0.2 };
	const face = (z: number) => k.sideMatrix([x + 11, plan.y + plan.d], z, P, "left");

	return [
		S(k.slabOf(plan, 34, 12, P, 2, 0.1), { tone: "hi" }),
		D([at(x + 11, plan.y + plan.d, 44.6)], { size: 0.5 }),
		k.faceTextSvg(face(40.4), name, { size: 3, tone: "hi", anchor: "middle" }),
		L(
			[37, 35.6]
				.map((z) => k.segment([x + 4, plan.y + plan.d, z], [x + 18, plan.y + plan.d, z], P))
				.join(""),
			{ tone: "faint" },
		),
	].join("");
}

/** The main stove: four burners, an oven door with a handle, and a row of knobs. */
function stove() {
	const out = [slab(STOVE, 0, TOP_Z, "mid", 0.6)];
	const y = STOVE.y + STOVE.d;
	out.push(L(k.sideSeam(STOVE, 18, P), { tone: "faint" }));
	out.push(
		slab({ x: STOVE.x + 8, y, w: STOVE.w - 16, d: 0.6, r: 0.2 }, 4, 11, "lo", 0.1),
		L(k.segment([STOVE.x + 14, y + 0.6, 13], [STOVE.x + STOVE.w - 14, y + 0.6, 13], P), {
			tone: "mid",
		}),
	);
	out.push(
		D(
			[10, 20, 30, 40, 50].map((dx) => at(STOVE.x + dx + 4, y, 20.5)),
			{ size: 0.7 },
		),
	);

	for (const [bx, by] of BURNERS) {
		out.push(S(k.cylinder(bx, by, 4.2, TOP_Z, 0.8, P, 24, 0.3), { tone: "lo" }));
		out.push(L(k.sideArc(bx, by, 2.4, TOP_Z + 0.8, P, 16), { tone: "faint" }));
	}

	// A pot on the back-left burner: the report cooks in it.
	const [px, py] = BURNERS[0] ?? [0, 0];
	out.push(S(k.cylinder(px, py, 5, TOP_Z + 0.8, 7, P, 28, 0.6), { tone: "hi" }));
	out.push(L(k.sideArc(px, py, 5, TOP_Z + 6.2, P, 20), { tone: "faint" }));
	out.push(slab({ x: px + 5, y: py - 0.6, w: 6, d: 1.2, r: 0.4 }, TOP_Z + 6, 1, "mid", 0.1));
	// The hood over the stove.
	out.push(slab({ x: STOVE.x + 4, y: STOVE.y, w: STOVE.w - 8, d: 12, r: 0.8 }, 40, 5, "mid", 0.5));
	out.push(
		k.faceTextSvg(front(STOVE, 8.4), "MAIN STOVE · NODE.JS", {
			size: 3,
			tone: "lo",
			anchor: "middle",
		}),
	);

	return out.join("");
}

/** The grill station: a grate on top, a drip tray, and its own pilot lamp. */
function grill() {
	const out = [slab(GRILL, 0, TOP_Z, "mid", 0.6)];
	out.push(L(k.sideSeam(GRILL, 18, P), { tone: "faint" }));
	const grate = { x: GRILL.x + 5, y: GRILL.y + 4, w: GRILL.w - 10, d: GRILL.d - 8, r: 0.6 };
	out.push(slab(grate, TOP_Z, 0.8, "lo", 0.2));
	const bars = [];

	for (let x = grate.x + 3; x < grate.x + grate.w - 1; x += 3) {
		bars.push(k.lineOnTop([x, grate.y + 0.8], [x, grate.y + grate.d - 0.8], TOP_Z + 0.8, P));
	}

	out.push(L(bars.join(""), { tone: "mid" }));
	out.push(
		slab({ x: GRILL.x + 10, y: GRILL.y + GRILL.d, w: GRILL.w - 20, d: 0.8, r: 0.2 }, 6, 4, "lo"),
	);
	out.push(
		k.faceTextSvg(front(GRILL, 13.4), "GRILL · GO EXECUTABLE", {
			size: 3,
			tone: "lo",
			anchor: "middle",
		}),
	);
	out.push(slab({ x: GRILL.x + 4, y: GRILL.y, w: GRILL.w - 8, d: 12, r: 0.8 }, 40, 5, "mid", 0.5));

	return out.join("");
}

/** A prep table against the back wall, with a cutting board and a knife on it, and a jar shelf on the side wall. */
function prep() {
	const table = { x: -22, y: -64, w: 46, d: 14, r: 0.8 };
	const out: string[] = [];

	for (const [x, y] of k.corners(table, 1.5)) {
		out.push(slab({ x: x - 1, y: y - 1, w: 2, d: 2, r: 0.4 }, 0, 16));
	}

	out.push(slab(table, 16, 2, "mid", 0.3));
	out.push(slab(k.insetPlan(table, 1.5), 5, 1, "lo", 0.2));
	const board = { x: table.x + 6, y: table.y + 3, w: 18, d: 9, r: 1 };
	out.push(slab(board, 18, 1.2, "hi", 0.3));
	out.push(L(k.planOutline(k.insetPlan(board, 1.2), 19.2, P, 3), { tone: "faint" }));
	out.push(slab({ x: table.x + 29, y: table.y + 6, w: 10, d: 1.4, r: 0.4 }, 18, 0.6, "lo", 0.1));
	out.push(slab({ x: table.x + 39, y: table.y + 5.8, w: 4, d: 1.8, r: 0.6 }, 18, 1.2, "mid", 0.2));
	// Three jars on a shelf on the side wall.
	const shelf = { x: FLOOR.x + 4, y: -20, w: 10, d: 34, r: 0.6 };
	out.push(slab(shelf, 30, 1.6, "mid", 0.3));

	for (const y of [-12, -3, 6]) {
		out.push(S(k.cylinder(shelf.x + 5, y, 3, 31.6, 6, P, 20, 0.4), { tone: "hi" }));
		out.push(S(k.cylinder(shelf.x + 5, y, 3.2, 37.6, 1.4, P, 20, 0.3), { tone: "mid" }));
	}

	return out.join("");
}

/** A cook robot with a chef's hat: a weighted base, a torso, a head with a visor. */
function cook({ x, y }: { x: number; y: number }) {
	return [
		`<path class="iso-halo" d="${k.haloOf({ x: x - 6, y: y - 6, w: 12, d: 12, r: 6 }, 0, 0.1, P)}" style="filter:blur(3px)"/>`,
		S(k.cylinder(x, y, 6, 0, 3, P, 32, 0.6), { tone: "mid" }),
		S(k.cylinder(x, y, 2, 3, 8, P, 18), { tone: "mid", crease: "none" }),
		S(k.cylinder(x, y, 5, 11, 16, P, 32, 0.8), { tone: "hi" }),
		L(k.sideArc(x, y, 5, 20, P, 20), { tone: "faint" }),
		S(k.cylinder(x, y, 1.6, 27, 2, P, 14), { tone: "mid", crease: "none" }),
		S(k.cylinder(x, y, 4.2, 29, 7, P, 28, 1.2), { tone: "hi" }),
		L(k.sideArc(x, y, 4.2, 33, P, 16), { tone: "lit" }),
		// The chef's hat: a band, then a puffed top.
		S(k.cylinder(x, y, 3.6, 36, 3, P, 24, 0.3), { tone: "hi" }),
		S(k.cylinder(x, y, 5, 39, 4, P, 28, 1.8), { tone: "hi" }),
	].join("");
}

function pass() {
	const out = [slab(PASS, 0, TOP_Z - 2, "mid", 0.6), slab(k.insetPlan(PASS, -1.2), TOP_Z - 2, 2)];
	out.push(L(k.sideSeam(PASS, 6, P), { tone: "faint" }));
	// The ticket rail along the back of the pass.
	out.push(
		slab({ x: PASS.x + 4, y: PASS.y + 1, w: PASS.w - 8, d: 1.2, r: 0.4 }, TOP_Z, 1.4, "lo", 0.1),
	);
	out.push(
		D(
			[10, 30, 50, 70].map((dx) => at(PASS.x + dx, PASS.y + 1.6, TOP_Z + 1.4)),
			{ size: 0.5 },
		),
	);

	return out.join("");
}

/** A plate: a rim, a well, and the report served on it. */
function plate({ x, y }: { x: number; y: number }) {
	return [
		S(k.cylinder(x, y, 6.5, TOP_Z, 1, P, 32, 0.3), { tone: "hi" }),
		L(k.sideArc(x, y, 4.4, TOP_Z + 1, P, 24), { tone: "faint" }),
		S(k.slabOf({ x: x - 3.4, y: y - 2.4, w: 6.8, d: 4.8, r: 0.6 }, TOP_Z + 1, 1.6, P, 3, 0.3), {
			tone: "hi",
		}),
		L(k.lineOnTop([x - 2.4, y - 0.8], [x + 2.4, y - 0.8], TOP_Z + 2.6, P), { tone: "mid" }),
		L(k.lineOnTop([x - 2.4, y + 0.8], [x + 1.2, y + 0.8], TOP_Z + 2.6, P), { tone: "mid" }),
	].join("");
}

/** The slip under each plate on the pass's front: which recipe, and the report's best seller. */
function slip(lang: "ts" | "go", first: Product | undefined) {
	const x = PLATES[lang].x;
	const face = (z: number) => k.sideMatrix([x, PASS.y + PASS.d + 1.2], z, P, "left");

	return (
		k.faceTextSvg(face(17), `route.${lang}`, { size: 3, tone: "hi", anchor: "middle" }) +
		k.faceTextSvg(face(13), first ? `${first.sku} ${dollars(first.cents)}` : "", {
			size: 2.6,
			tone: "mid",
			anchor: "middle",
		})
	);
}

const ART = {
	room: room(),
	recipes: { ts: recipe(-98, "route.ts"), go: recipe(150, "route.go") },
	prep: prep(),
	stove: stove(),
	grill: grill(),
	headCook: cook(HEAD_COOK),
	grillCook: cook(GRILL_COOK),
	pass: pass(),
	plates: { ts: plate(PLATES.ts), go: plate(PLATES.go) },
};
// The flames under the pot and the glow on the grill: lit only while that station cooks.
const FLAMES = BURNERS.map(([bx, by]) =>
	S(k.cylinder(bx, by, 3, TOP_Z + 0.8, 0.6, P, 20, 0.2), { tone: "hi", lit: true }),
).join("");
const GLOW = S(
	k.slabOf(
		{ x: GRILL.x + 8, y: GRILL.y + 6, w: GRILL.w - 16, d: GRILL.d - 12, r: 0.6 },
		TOP_Z + 0.9,
		0.3,
		P,
		3,
	),
	{ tone: "hi", lit: true, flat: true },
);
const PILOT = S(k.cylinder(GRILL.x + GRILL.w - 6, GRILL.y + GRILL.d, 1.2, 19, 0.6, P, 16), {
	tone: "hi",
	lit: true,
});
const METER_AT = {
	stove: k.sideMatrix([METERS.stove.x, FLOOR.y + 4], METERS.stove.z, P, "left"),
	grill: k.sideMatrix([METERS.grill.x, FLOOR.y + 4], METERS.grill.z, P, "left"),
};
const METER_TICKS = Array.from({ length: 12 }, (_, i) => {
	const a = (i / 12) * 2 * Math.PI;
	const inner = i % 3 === 0 ? METER_R - 2.6 : METER_R - 1.8;
	const outer = METER_R - 0.8;

	return `M${(Math.sin(a) * inner).toFixed(2)} ${(-Math.cos(a) * inner).toFixed(2)}L${(Math.sin(a) * outer).toFixed(2)} ${(-Math.cos(a) * outer).toFixed(2)}`;
}).join("");
// The ticket, passed from the head cook to the grill cook: Node.js forwarding a Go request.
const TICKET = k.pathOf([
	at(HEAD_COOK.x + 8, HEAD_COOK.y, 30),
	at(GRILL_COOK.x - 8, GRILL_COOK.y, 30),
]);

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
	head: pin(HEAD_COOK.x, HEAD_COOK.y, 46),
	grill: pin(GRILL_COOK.x, GRILL_COOK.y, 46),
};
// One colour per kind of content: blue is route.ts and its CPU, cyan is route.go and its CPU.
const TINT_CSS = `
.iso{--kt-ts:#2f6fb5;--kt-go:#007d9c}
.dark .iso{--kt-ts:#7fb2f0;--kt-go:#6fd3ea}
.kt-ts{--tint:var(--kt-ts)}
.kt-go{--tint:var(--kt-go)}
.kt-ts,.kt-go{
  --anatomy-paper:color-mix(in oklab,var(--tint) 14%,var(--anatomy-card));--anatomy-face:var(--anatomy-paper);
  --anatomy-top:color-mix(in oklab,var(--tint) 30%,var(--anatomy-card));--anatomy-lit-top:var(--anatomy-top);
  --anatomy-shade-0:color-mix(in oklab,var(--tint) 46%,var(--anatomy-card));--anatomy-shade-1:color-mix(in oklab,var(--tint) 40%,var(--anatomy-card));
  --anatomy-shade-2:color-mix(in oklab,var(--tint) 34%,var(--anatomy-card));--anatomy-shade-3:color-mix(in oklab,var(--tint) 28%,var(--anatomy-card));
  --anatomy-lit-shade:var(--anatomy-shade-1);
  --anatomy-hi:var(--tint);--anatomy-mid:var(--tint);--anatomy-lo:color-mix(in oklab,var(--tint) 60%,var(--anatomy-card));--anatomy-lit:var(--tint)}
.kt-flow{stroke:var(--tint);stroke-width:1.4;stroke-dasharray:3 4}
.iso .iso-plate{padding:40px 8px 44px}
@keyframes kt-sweep{from{transform:rotate(0deg)}}
@keyframes kt-flicker{50%{opacity:.55}}`;

// Transitions, not keyframes: stepping quickly retargets the motion instead of queueing it.
// Important, so it beats the inline `transition` each moving part sets. `animate-none!` is for the same reason.
const motion = "motion-reduce:transition-none!";
const show = (on: boolean, delay = 0): CSSProperties => ({
	opacity: on ? 1 : 0,
	transition: `opacity 300ms ease ${on ? delay : 0}ms`,
});

/** A gas meter: the needle sweeps to the CPU time the station spent, over the batch's real time. */
function Meter({
	at,
	cpu,
	took,
	lang,
}: {
	at: string;
	cpu: number;
	took: number;
	lang: "ts" | "go";
}) {
	const turn = (cpu / METER_TURN_MS) * 360;

	return (
		<g className={`kt-${lang}`} transform={at}>
			<circle
				fill="var(--anatomy-paper)"
				r={METER_R}
				stroke="var(--anatomy-mid)"
				strokeWidth="0.5"
			/>
			<path d={METER_TICKS} stroke="var(--anatomy-lo)" strokeWidth="0.5" />
			<path
				className="motion-reduce:animate-none!"
				d={`M0 1.6V${-(METER_R - 2)}`}
				key={`${lang}-${cpu}`}
				stroke="var(--anatomy-lit)"
				strokeLinecap="round"
				strokeWidth="0.9"
				style={{
					transform: `rotate(${turn}deg)`,
					transformOrigin: "0 0",
					animation: cpu > 0 ? `kt-sweep ${took}ms linear both` : undefined,
				}}
			/>
			<circle fill="var(--anatomy-mid)" r="0.9" />
			<text
				className="iso-face-text"
				data-tone="mid"
				fontSize="3.4"
				textAnchor="middle"
				y={METER_R + 5}
			>
				{cpu > 0 ? `${ms(cpu)} CPU` : "0 ms"}
			</text>
		</g>
	);
}

// The tints serve both views, so the wrapper renders them once.
const tints = (
	<style href="anatomy-iso-kitchen" precedence="default">
		{k.ISO_CSS + TINT_CSS}
	</style>
);

/** Two views of the same Step and Trace, one at a time: the Analogy (the kitchen) and the Technical view (each route's path and CPU time). */
export default function Visualization(props: VisualizationProps) {
	return (
		<div className="iso w-full">
			{tints}
			<ViewSwitch analogy={<Kitchen {...props} />} technical={<RouteCompare {...props} />} />
		</div>
	);
}

/**
 * A restaurant kitchen. The head cook (Node.js) takes every ticket at the pass and cooks route.ts at
 * the main stove; the grill cook (the Go executable) cooks route.go at a station set up before opening.
 * Both plates carry the same report, and each station's gas meter shows the CPU time it burned.
 */
function Kitchen(props: VisualizationProps) {
	const {
		stage,
		stoveOn,
		grillLit,
		grillOn,
		passing,
		plates,
		first,
		meters,
		ts,
		go,
		tsCpu,
		goCpu,
		saved,
		shown,
		readout,
		behind,
	} = story(props);
	// The totals join the description once measured, so a screen reader meets them on Step 7 too.
	const cpuSentence = shown.go
		? ` Over ${go.requests} requests each, route.ts burned ${ms(tsCpu)} of CPU and route.go ${ms(goCpu)}, ${saved}% less.`
		: "";

	return (
		<figure className="iso flex w-full max-w-[80rem] flex-col items-center gap-4">
			<div className="iso-plate w-full">
				<div aria-hidden="true" className="iso-plate-corners">
					<span className="iso-plate-corner" data-corner="fig">
						Fig 1
					</span>
					<span className="iso-plate-corner" data-corner="title">
						One report, route.ts and route.go
					</span>
					<span className="iso-plate-corner" data-corner="hint">
						← → step the run
					</span>
					<span className="iso-plate-corner" data-corner="readout">
						{readout}
					</span>
				</div>
				<SceneWithPanel rows={behind} stage={stage}>
					<div className="relative">
						<svg
							aria-label={`A kitchen. The head cook, Node.js, cooks the sales report from route.ts at the main stove; the grill cook, the Go executable, cooks it from route.go. Both plates show ${first?.sku ?? ""} as the best seller.${cpuSentence} Now: ${readout}.`}
							className="iso-svg"
							role="img"
							viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
						>
							<g dangerouslySetInnerHTML={html(ART.room)} />
							<g className="kt-ts" dangerouslySetInnerHTML={html(ART.recipes.ts)} />
							<g className="kt-go" dangerouslySetInnerHTML={html(ART.recipes.go)} />
							<Meter
								at={METER_AT.stove}
								cpu={meters.stove}
								lang={meters.forGo ? "go" : "ts"}
								took={meters.ms}
							/>
							<Meter at={METER_AT.grill} cpu={meters.grill} lang="go" took={meters.ms} />
							<g dangerouslySetInnerHTML={html(ART.prep + ART.stove + ART.grill)} />
							<g
								className={`kt-ts ${motion} motion-reduce:animate-none!`}
								dangerouslySetInnerHTML={html(FLAMES)}
								style={{
									...show(stoveOn),
									animation: stoveOn ? "kt-flicker 700ms ease-in-out infinite" : undefined,
								}}
							/>
							<g
								className={`kt-go ${motion} motion-reduce:animate-none!`}
								dangerouslySetInnerHTML={html(GLOW)}
								style={{
									...show(grillOn),
									animation: grillOn ? "kt-flicker 900ms ease-in-out infinite" : undefined,
								}}
							/>
							<g
								className={`kt-go ${motion}`}
								dangerouslySetInnerHTML={html(PILOT)}
								style={show(grillLit)}
							/>
							<g className="kt-ts" dangerouslySetInnerHTML={html(ART.headCook)} />
							{/* The grill cook waits in the dark until the first Go request starts the executable. */}
							<g
								className={`kt-go ${motion}`}
								dangerouslySetInnerHTML={html(ART.grillCook)}
								style={{ opacity: grillLit ? 1 : 0.4, transition: "opacity 300ms ease" }}
							/>
							<g dangerouslySetInnerHTML={html(ART.pass)} />
							<g className={`kt-ts ${motion}`} style={show(plates.ts)}>
								<g dangerouslySetInnerHTML={html(ART.plates.ts + slip("ts", first))} />
							</g>
							<g className={`kt-go ${motion}`} style={show(plates.go, 150)}>
								<g dangerouslySetInnerHTML={html(ART.plates.go + slip("go", first))} />
							</g>
							<g className="kt-go">
								<path
									className={`iso-line kt-flow ${motion}`}
									d={TICKET}
									style={{ opacity: passing ? 1 : 0, transition: "opacity 300ms ease" }}
								/>
							</g>
						</svg>
						{/* Speech bubbles: HTML over the figure, so the words stay readable at any size. */}
						<Say at={SAYS.grill} on={stage === stepAt("recipes")}>
							My station is set up. No Go compiler needed tonight.
						</Say>
						<Say at={SAYS.head} on={stage === stepAt("opens")}>
							Doors open! Every ticket comes to me first.
						</Say>
						<Say at={SAYS.head} on={stage === stepAt("ts-report")}>
							One sales report. I'll cook this one myself.
						</Say>
						<Say at={SAYS.grill} on={stage === stepAt("grill")}>
							My first ticket! Lighting the grill.
						</Say>
						<Say at={SAYS.head} on={stage === stepAt("plates")}>
							Two plates, not a crumb different.
						</Say>
						<Say at={SAYS.head} on={stage === stepAt("ts-batch")}>
							{ts.requests} tickets. Watch my gas meter!
						</Say>
						<Say at={SAYS.grill} on={stage === stepAt("go-batch")}>
							Same {go.requests} plates, less gas.
						</Say>
					</div>
				</SceneWithPanel>
			</div>
			<figcaption className="iso-legend">
				<span className="iso-keys">
					<Key color="var(--kt-ts)">
						<code>route.ts</code>, cooked by Node.js
						{shown.ts ? `: ${ms(tsCpu)} of CPU for ${ts.requests} requests` : ""}
					</Key>
					<Key color="var(--kt-go)">
						<code>route.go</code>, cooked by the Go executable and passed on by Node.js
						{shown.go ? `: ${ms(goCpu)} of CPU for ${go.requests} requests, both counted` : ""}
					</Key>
				</span>
				<span className="iso-caption">
					Each gas meter shows the CPU time its process spent on the latest {ts.requests} requests.
				</span>
			</figcaption>
		</figure>
	);
}
