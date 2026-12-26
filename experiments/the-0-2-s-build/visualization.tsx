"use client";

import type { VisualizationProps } from "@workspace/trace";
import type { CSSProperties } from "react";
import { SceneWithPanel } from "@workspace/design-system/components/behind-the-scene";
import { Key, Say } from "@workspace/design-system/components/scene-text";
import { ViewSwitch } from "@workspace/design-system/components/view-switch";
import * as k from "@workspace/iso-kit";
import experiment from "./experiment";
import { type Line, ms, type Spot, stepAt, story } from "./story";
import TaskTable from "./task-table";

// World units: x along the workshop, y toward the viewer, z up. Built once at module load.
const W = 600;
const H = 330;
// The part of the W × H canvas the scene is drawn in: the frame crops to it so the scene fills the figure.
const VIEW = { x: 75, y: 0, w: 450, h: 330 };
const FLOOR = { x: -170, y: -70, w: 350, d: 112, r: 6 };
const WALL_H = 48;
const TOP_Z = 24; // bench, shelf and cabinet tops
const LAPTOP = { bench: { x: -128, y: 6, w: 64, d: 16, r: 1 }, robot: { x: -96, y: -10 } };
const CI = { bench: { x: 76, y: 6, w: 64, d: 16, r: 1 }, robot: { x: 108, y: -10 } };
const SHELF = {
	laptop: { x: -164, y: -64, w: 40, d: 12, r: 0.8 },
	ci: { x: 132, y: -64, w: 40, d: 12, r: 0.8 },
};
const REMOTE = { x: -28, y: -64, w: 44, d: 16, r: 1 };
const BOX = { w: 10, d: 8, h: 7, gap: 2 };
// The wall clock: a dial on the back wall whose hand sweeps for each run's real time.
const CLOCK = { x: -66, z: 32, r: 12 };
const CLOCK_TURN_MS = 3000;
// The remote cache's screen, on the cabinet's front: it lists the archives stored so far.
const SCREEN = { x: REMOTE.x + 3, y: REMOTE.y + REMOTE.d, w: 32, d: 0.6, r: 0.2 };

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

function room() {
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
	out.push(slab({ x: FLOOR.x, y: FLOOR.y, w: FLOOR.w, d: 4, r: 0.8 }, 0, WALL_H, "mid", 0.6));
	out.push(
		slab({ x: FLOOR.x, y: FLOOR.y + 4, w: 4, d: FLOOR.d - 4, r: 0.8 }, 0, WALL_H, "mid", 0.6),
	);
	// The Experiment's short name, painted on the floor of the aisle like a workshop floor marking.
	out.push(
		k.faceTextSvg(
			k.topMatrix([4, 32], 0.1, P),
			(experiment.formerTitle ?? experiment.topic).toUpperCase(),
			{
				size: 7,
				tone: "lo",
				anchor: "middle",
			},
		),
	);
	// A low partition: the laptop on the left, the CI runner on the right, the remote cache between them.
	out.push(slab({ x: 50, y: FLOOR.y + 4, w: 3, d: 70, r: 0.6 }, 0, 18, "mid", 0.4));

	// One mat per machine.
	for (const plan of [
		{ x: -150, y: -22, w: 96, d: 56, r: 3 },
		{ x: 62, y: -22, w: 96, d: 56, r: 3 },
	]) {
		out.push(S(k.slabOf(plan, 0, 0.6, P, 3), { tone: "lo", crease: "none" }));
		out.push(L(k.planOutline(k.insetPlan(plan, 2.5), 0.6, P, 3), { tone: "faint" }));
	}

	return out.join("");
}

/** A shelf on four legs against the back wall: the machine's `.turbo/cache`. */
function shelf(plan: k.Plan) {
	const out: string[] = [];

	for (const [x, y] of k.corners(plan, 0.5)) {
		out.push(slab({ x: x - 1, y: y - 1, w: 2, d: 2, r: 0.4 }, 0, TOP_Z - 2));
	}

	out.push(slab(plan, TOP_Z - 2, 2, "mid", 0.3));
	out.push(slab(plan, 6, 1.4, "mid", 0.3));

	return out.join("");
}

/** The remote cache: a server cabinet in the middle, reachable from both machines. */
function cabinet() {
	const out = [slab(REMOTE, 0, TOP_Z, "mid", 0.6)];
	const face = REMOTE.y + REMOTE.d;

	out.push(
		L(k.segment([REMOTE.x + 3, face, 6], [REMOTE.x + REMOTE.w - 3, face, 6], P), {
			tone: "faint",
		}),
	);
	out.push(S(k.slabOf(SCREEN, 9, 12, P, 3, 0.2), { tone: "lo" }));

	out.push(
		D(
			[6, 12, 18].map((z) => at(REMOTE.x + REMOTE.w - 6, face, z + 3)),
			{ size: 0.5 },
		),
	);
	out.push(
		k.faceTextSvg(k.sideMatrix([REMOTE.x + REMOTE.w / 2, face], 3, P, "left"), "REMOTE CACHE", {
			size: 3,
			tone: "lo",
			anchor: "middle",
		}),
	);

	return out.join("");
}

/** A workbench with the build press on its left end. */
function bench(plan: k.Plan, label: string) {
	const out = [
		slab(plan, 0, TOP_Z - 2, "mid", 0.6),
		slab(k.insetPlan(plan, -1.2), TOP_Z - 2, 2, "mid", 0.4),
	];
	out.push(L(k.sideSeam(plan, 6, P), { tone: "faint" }));
	out.push(
		k.faceTextSvg(k.sideMatrix([plan.x + plan.w / 2, plan.y + plan.d], 9, P, "left"), label, {
			size: 3.4,
			tone: "lo",
			anchor: "middle",
		}),
	);
	out.push(slab({ x: plan.x + 3, y: plan.y + 2, w: 16, d: 12, r: 1 }, TOP_Z, 12, "mid", 0.5));

	return out.join("");
}

/** The build press's head, on top of its body: it pumps while the robot builds. */
const pressHead = (plan: k.Plan) =>
	slab({ x: plan.x + 7, y: plan.y + 5, w: 8, d: 6, r: 0.6 }, TOP_Z + 12, 3, "mid", 0.3);

/** A builder robot: a weighted base, a torso, a head with a visor. */
function robot({ x, y }: { x: number; y: number }) {
	return [
		`<path class="iso-halo" d="${k.haloOf({ x: x - 6, y: y - 6, w: 12, d: 12, r: 6 }, 0, 0.1, P)}" style="filter:blur(3px)"/>`,
		S(k.cylinder(x, y, 6, 0, 3, P, 32, 0.6), { tone: "mid" }),
		S(k.cylinder(x, y, 2, 3, 8, P, 18), { tone: "mid", crease: "none" }),
		S(k.cylinder(x, y, 5, 11, 18, P, 32, 0.8), { tone: "hi" }),
		L(k.sideArc(x, y, 5, 20, P, 20), { tone: "faint" }),
		S(k.cylinder(x, y, 1.6, 29, 2, P, 14), { tone: "mid", crease: "none" }),
		S(k.cylinder(x, y, 4.2, 31, 8, P, 28, 1.2), { tone: "hi" }),
		L(k.sideArc(x, y, 4.2, 35.5, P, 16), { tone: "lit" }),
	].join("");
}

/** A spot a task never ran in: a chalk outline on the bench top, with the task's name inside. */
const gap = (x: number, y: number, z: number, name: string) =>
	L(
		k.planOutline(
			{ x: x + 0.6, y: y + 0.6, w: BOX.w - 1.2, d: BOX.d - 1.2, r: 0.6 },
			z + 0.1,
			P,
			3,
		),
		{
			tone: "mid",
		},
	) +
	k.faceTextSvg(k.topMatrix([x + BOX.w / 2, y + BOX.d / 2 + 1], z + 0.1, P), name, {
		size: 2.4,
		tone: "mid",
		anchor: "middle",
	});

/** One cache archive, a box named after its task hash. */
const archive = (x: number, y: number, z: number) => {
	const plan = { x, y, w: BOX.w, d: BOX.d, r: 0.6 };

	return (
		S(k.slabOf(plan, z, BOX.h, P, 3, 0.4), { tone: "hi" }) +
		L(k.lineOnTop([x + BOX.w / 2, y + 0.6], [x + BOX.w / 2, y + BOX.d - 0.6], z + BOX.h, P), {
			tone: "mid",
		})
	);
};

// Three slots per surface, one per task (ui, docs, web).
const slots = (plan: k.Plan, from: number, z: number) =>
	[0, 1, 2].map((i) => {
		const x = plan.x + from + i * (BOX.w + BOX.gap);
		const y = plan.y + (plan.d - BOX.d) / 2;

		return { art: archive(x, y, z), x, y, z, gap: (name: string) => gap(x, y, z, name) };
	});
type Slot = ReturnType<typeof slots>[number];
type Task = { name: string; hash: string };

/** A box's label on its front: the task's name, and its hash underneath. */
const boxLabel = ({ x, y, z }: Slot, { name, hash }: Task) => {
	const at = (h: number) => k.sideMatrix([x + BOX.w / 2, y + BOX.d], z + h, P, "left");

	return (
		k.faceTextSvg(at(4.3), name, { size: 2.6, tone: "hi", anchor: "middle" }) +
		k.faceTextSvg(at(1.3), hash.slice(0, 6), { size: 2, tone: "mid", anchor: "middle" })
	);
};

/** What the remote cache's screen shows: every archive stored so far, by task and hash. */
const screenText = (stored: Task[]) => {
	const line = (row: number, text: string, tone: k.Tone) =>
		k.faceTextSvg(
			k.sideMatrix([SCREEN.x + 2, SCREEN.y + SCREEN.d], 19.2 - row * 2.2, P, "left"),
			text,
			{
				size: 2,
				tone,
			},
		);

	if (stored.length === 0) {
		return line(0, "STORED", "mid") + line(1, "empty", "faint");
	}

	return (
		line(0, "STORED", "mid") +
		stored.map((t, i) => line(i + 1, `${t.name} ${t.hash.slice(0, 8)}`, "hi")).join("")
	);
};

const ART = {
	room: room(),
	back: shelf(SHELF.laptop) + shelf(SHELF.ci) + cabinet(),
	benches: bench(LAPTOP.bench, "YOUR LAPTOP") + bench(CI.bench, "CI RUNNER"),
	robots: robot(LAPTOP.robot) + robot(CI.robot),
	laptopShelf: slots(SHELF.laptop, 3, TOP_Z),
	remote: slots(REMOTE, 5, TOP_Z),
	laptopBench: slots(LAPTOP.bench, 24, TOP_Z),
	ciBench: slots(CI.bench, 24, TOP_Z),
};
const lampAt = (plan: k.Plan) =>
	S(k.cylinder(plan.x + 11, plan.y + 8, 1.8, TOP_Z + 15, 2.4, P, 20, 0.5), {
		tone: "hi",
		lit: true,
	});
const LAMP = { laptop: lampAt(LAPTOP.bench), ci: lampAt(CI.bench) };
const PRESS = { laptop: pressHead(LAPTOP.bench), ci: pressHead(CI.bench) };
const CLOCK_AT = k.sideMatrix([CLOCK.x, FLOOR.y + 4], CLOCK.z, P, "left");
const CLOCK_TICKS = Array.from({ length: 12 }, (_, i) => {
	const a = (i / 12) * 2 * Math.PI;
	const [inner, outer] =
		i % 3 === 0 ? [CLOCK.r - 2.6, CLOCK.r - 0.8] : [CLOCK.r - 1.8, CLOCK.r - 0.8];

	return `M${(Math.sin(a) * inner).toFixed(2)} ${(-Math.cos(a) * inner).toFixed(2)}L${(Math.sin(a) * outer).toFixed(2)} ${(-Math.cos(a) * outer).toFixed(2)}`;
}).join("");
// Where a box on a bench came from, on screen: a hit slides it in from that shelf or the remote cache.
const slideFrom = (from: Slot[], to: Slot[]) =>
	to.map((t, i) => {
		const f = from[i] ?? t;
		const [fx, fy] = k.iso([f.x, f.y, f.z], P);
		const [tx, ty] = k.iso([t.x, t.y, t.z], P);

		return [fx - tx, fy - ty] as const;
	});
const SLIDE = {
	laptop: slideFrom(ART.laptopShelf, ART.laptopBench),
	ci: slideFrom(ART.remote, ART.ciBench),
};
const flow = (from: k.Point3, to: k.Point3) => k.pathOf([at(...from), at(...to)]);
const UPLOAD = flow(
	[LAPTOP.bench.x + 40, LAPTOP.bench.y, TOP_Z + 8],
	[REMOTE.x + 10, REMOTE.y + REMOTE.d, TOP_Z + 8],
);
const DOWNLOAD = flow(
	[REMOTE.x + REMOTE.w - 10, REMOTE.y + REMOTE.d, TOP_Z + 8],
	[CI.bench.x + 30, CI.bench.y, TOP_Z + 8],
);

const html = (markup: string) => ({ __html: markup });
// Where each speech bubble or sign points, as a share of the figure.
const pin = (x: number, y: number, z: number): CSSProperties => {
	const [px, py] = k.iso([x, y, z], P);

	return {
		left: `${((px - VIEW.x) / VIEW.w) * 100}%`,
		top: `${((py - VIEW.y) / VIEW.h) * 100}%`,
	};
};

const SAYS = {
	laptop: pin(LAPTOP.robot.x, LAPTOP.robot.y, 46),
	ci: pin(CI.robot.x, CI.robot.y, 46),
	remote: pin(REMOTE.x + REMOTE.w / 2, REMOTE.y, 44),
};
// One colour per kind of content: yellow is built by a build script, teal comes from the local cache,
// blue from the remote cache.
const TINT_CSS = `
.iso{--ws-built:var(--primary);--ws-built-line:color-mix(in oklab,var(--primary) 55%,#000);--ws-local:#00696c;--ws-remote:#3e63dd}
.dark .iso{--ws-built-line:var(--primary);--ws-local:#7dd5d7;--ws-remote:#8db4ff}
.ws-built{--tint:var(--ws-built);--tint-line:var(--ws-built-line)}
.ws-local{--tint:var(--ws-local);--tint-line:var(--ws-local)}
.ws-remote{--tint:var(--ws-remote);--tint-line:var(--ws-remote)}
.ws-built,.ws-local,.ws-remote{
  --anatomy-paper:color-mix(in oklab,var(--tint) 14%,var(--anatomy-card));--anatomy-face:var(--anatomy-paper);
  --anatomy-top:color-mix(in oklab,var(--tint) 30%,var(--anatomy-card));--anatomy-lit-top:var(--anatomy-top);
  --anatomy-shade-0:color-mix(in oklab,var(--tint) 46%,var(--anatomy-card));--anatomy-shade-1:color-mix(in oklab,var(--tint) 40%,var(--anatomy-card));
  --anatomy-shade-2:color-mix(in oklab,var(--tint) 34%,var(--anatomy-card));--anatomy-shade-3:color-mix(in oklab,var(--tint) 28%,var(--anatomy-card));
  --anatomy-lit-shade:var(--anatomy-shade-1);
  --anatomy-hi:var(--tint-line);--anatomy-mid:var(--tint-line);--anatomy-lo:color-mix(in oklab,var(--tint-line) 60%,var(--anatomy-card));--anatomy-lit:var(--tint-line)}
.ws-flow{stroke:var(--tint-line);stroke-width:1.4;stroke-dasharray:3 4}
.iso .iso-plate{padding:40px 8px 44px}
@keyframes ws-sweep{from{transform:rotate(0deg)}}
@keyframes ws-slide{from{transform:translate(var(--dx),var(--dy))}}
@keyframes ws-pump{50%{transform:translateY(1.6px)}}`;

// Transitions, not keyframes: stepping quickly retargets the motion instead of queueing it.
// Important, so it beats the inline `transition` each moving part sets. `animate-none!` is for the same reason.
const motion = "motion-reduce:transition-none!";
const fade = (on: boolean, delay = 0): CSSProperties => ({
	opacity: on ? 1 : 0,
	transform: on ? "none" : "translateY(-6px)",
	transition: `opacity 300ms ease ${on ? delay : 0}ms, transform 300ms cubic-bezier(0.23, 1, 0.32, 1) ${on ? delay : 0}ms`,
});

/** What a slot shows: a spot from the story, or a planned box before the first run builds anything. */
type Shown = { kind: Spot["kind"] | "planned"; hash?: string };

/** Boxes in their slots, one spot per task: each tinted by where it came from, or a gap if it never ran. */
function Boxes({
	at,
	spots,
	tasks,
	delay = 0,
	slide,
}: {
	at: Slot[];
	spots: (Shown | undefined)[];
	tasks: Task[];
	delay?: number;
	slide?: readonly (readonly [number, number])[];
}) {
	return at.map((slot, i) => {
		const task = tasks[i];
		const spot = spots[i];
		const kind = spot?.kind ?? "built";
		const from = slide?.[i];
		// A cache hit: the box isn't built, it slides over from where it was stored.
		const sliding = from && (kind === "local" || kind === "remote");
		// A box keeps its task's name, and shows the hash it was saved under in this run.
		const label = task ? { name: task.name, hash: spot?.hash || task.hash } : undefined;
		const art =
			kind === "skipped"
				? slot.gap(task?.name ?? "")
				: slot.art + (label ? boxLabel(slot, label) : "");

		return (
			<g
				className={`${motion} ws-${kind}`}
				key={slot.art}
				style={{
					...fade(spot !== undefined, delay + i * 120),
					// A planned box: its label exists before anything is built.
					...(kind === "planned" ? { opacity: 0.45 } : {}),
				}}
			>
				<g
					className="motion-reduce:animate-none!"
					dangerouslySetInnerHTML={html(art)}
					key={`${kind}-${label?.hash}`}
					style={
						sliding
							? // Safe: CSSProperties has no index signature for the custom properties --dx and --dy.
								({
									"--dx": `${from[0]}px`,
									"--dy": `${from[1]}px`,
									animation: `ws-slide 420ms cubic-bezier(0.23, 1, 0.32, 1) ${i * 90}ms both`,
								} as CSSProperties)
							: undefined
					}
				/>
			</g>
		);
	});
}

/** The wall clock: the hand sweeps from 0 to the run's time, at the run's real speed. */
function Clock({ run, ms: took, done }: { run: number; ms: number; done: boolean }) {
	const turn = (took / CLOCK_TURN_MS) * 360;

	return (
		<g transform={CLOCK_AT}>
			<circle
				fill="var(--anatomy-paper)"
				r={CLOCK.r}
				stroke="var(--anatomy-mid)"
				strokeWidth="0.5"
			/>
			<path d={CLOCK_TICKS} stroke="var(--anatomy-lo)" strokeWidth="0.5" />
			<path
				className="motion-reduce:animate-none!"
				d={`M0 1.6V${-(CLOCK.r - 2)}`}
				key={`${run}-${took > 0}`}
				stroke="var(--anatomy-lit)"
				strokeLinecap="round"
				strokeWidth="0.9"
				style={{
					transform: `rotate(${turn}deg)`,
					transformOrigin: "0 0",
					animation: took > 0 ? `ws-sweep ${took}ms linear both` : undefined,
				}}
			/>
			<circle fill="var(--anatomy-mid)" r="0.9" />
			<text
				className="iso-face-text"
				data-tone="mid"
				fontSize="3.6"
				textAnchor="middle"
				y={CLOCK.r + 5}
			>
				{done ? ms(took) : "…"}
			</text>
		</g>
	);
}

// The tints serve both views, so the wrapper renders them once.
const tints = (
	<style href="anatomy-iso-workshop" precedence="default">
		{k.ISO_CSS + TINT_CSS}
	</style>
);

/** Two views of the same Step and Trace, one at a time: the Analogy (the workshop) and the Technical view (a table of every task in every run). */
export default function Visualization(props: VisualizationProps) {
	return (
		<div className="iso w-full">
			{tints}
			<ViewSwitch analogy={<Workshop {...props} />} technical={<TaskTable {...props} />} />
		</div>
	);
}

/**
 * A workshop with two machines and a remote cache between them. The laptop builds each task once and
 * shelves its output as a box named after the task hash; the next run takes the box off the shelf.
 * The CI runner has an empty shelf, so it fetches the same boxes from the remote cache.
 */
function Workshop(props: VisualizationProps) {
	const {
		stage,
		run,
		runs,
		tasks,
		building,
		laptopShelf,
		remoteShelf,
		stored,
		laptopBench,
		ciBench,
		leftOut,
		lines,
		cold,
		warm,
		ci,
		affected,
		readout,
		behind,
	} = story(props);
	const hashes = tasks.map((t) => `${t.name} ${t.hash.slice(0, 8)}`).join(", ");

	return (
		<figure className="iso flex w-full max-w-[80rem] flex-col items-center gap-4">
			<div className="iso-plate w-full">
				<div aria-hidden="true" className="iso-plate-corners">
					<span className="iso-plate-corner" data-corner="fig">
						Fig 1
					</span>
					<span className="iso-plate-corner" data-corner="title">
						Four runs of turbo run build
					</span>
					<span className="iso-plate-corner" data-corner="hint">
						← → step the runs
					</span>
					<span className="iso-plate-corner" data-corner="readout">
						{readout}
					</span>
				</div>
				<SceneWithPanel rows={behind} stage={stage}>
					<div className="relative">
						<svg
							aria-label={`A workshop. On the laptop, a robot builds ${tasks.length} tasks (${hashes}) in ${ms(cold)} and shelves each output as a box named after its hash, uploading a copy to the remote cache. The second run takes the boxes off the shelf in ${ms(warm)}. A CI runner with an empty shelf fetches them from the remote cache in ${ms(ci)}. On a branch that changes web, the runner builds with --affected in ${ms(affected)}: web rebuilds, ui comes off its shelf, and ${leftOut.join(", ")} never runs. Now: ${readout}.`}
							className="iso-svg"
							role="img"
							viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
						>
							<g dangerouslySetInnerHTML={html(ART.room + ART.back)} />
							<Clock
								done={runs[run - 1]?.done ?? false}
								ms={stage === stepAt("fingerprint") ? 0 : (runs[run - 1]?.ms ?? 0)}
								run={run}
							/>
							<g className="ws-remote" dangerouslySetInnerHTML={html(screenText(stored))} />
							<Boxes
								at={ART.laptopShelf}
								spots={laptopShelf.map((on) => (on ? { kind: "local" } : undefined))}
								tasks={tasks}
							/>
							<Boxes
								at={ART.remote}
								delay={200}
								spots={remoteShelf.map((on) => (on ? { kind: "remote" } : undefined))}
								tasks={tasks}
							/>
							<g dangerouslySetInnerHTML={html(ART.robots + ART.benches + PRESS.ci)} />
							{/* The press pumps only while the laptop builds: a cache hit does no work. */}
							<g
								className="motion-reduce:animate-none!"
								dangerouslySetInnerHTML={html(PRESS.laptop)}
								style={{
									animation:
										stage === stepAt("cold") ? "ws-pump 380ms ease-in-out infinite" : undefined,
								}}
							/>
							<g
								className={motion}
								dangerouslySetInnerHTML={html(LAMP.laptop)}
								style={{ opacity: building ? 1 : 0, transition: "opacity 200ms ease" }}
							/>
							<Boxes
								at={ART.laptopBench}
								spots={
									stage === stepAt("fingerprint")
										? tasks.map(() => ({ kind: "planned" }))
										: laptopBench
								}
								slide={SLIDE.laptop}
								tasks={tasks}
							/>
							<Boxes at={ART.ciBench} delay={200} spots={ciBench} slide={SLIDE.ci} tasks={tasks} />
							<g className="ws-remote">
								<path
									className={`iso-line ws-flow ${motion}`}
									d={UPLOAD}
									style={{
										opacity: stage === stepAt("saved") ? 1 : 0,
										transition: "opacity 300ms ease",
									}}
								/>
								<path
									className={`iso-line ws-flow ${motion}`}
									d={DOWNLOAD}
									style={{
										opacity: stage === stepAt("remote-hit") ? 1 : 0,
										transition: "opacity 300ms ease",
									}}
								/>
							</g>
						</svg>
						{/* Speech bubbles: HTML over the figure, so the words stay readable at any size. */}
						<Say at={SAYS.laptop} on={stage === stepAt("fingerprint")}>
							First, a label for every part.
						</Say>
						<Say at={SAYS.laptop} on={stage === stepAt("cold")}>
							No box with this label. I'll build it.
						</Say>
						<Say at={SAYS.remote} on={stage === stepAt("saved")}>
							A copy for the shared store!
						</Say>
						<Say at={SAYS.laptop} on={stage === stepAt("local-hit")}>
							I know this label! No building.
						</Say>
						<Say at={SAYS.laptop} on={stage === stepAt("full-turbo")}>
							Every box was on the shelf. Done!
						</Say>
						<Say at={SAYS.ci} on={stage === stepAt("remote-hit")}>
							My shelf is empty, but the shared store has the boxes.
						</Say>
						<Say at={SAYS.ci} on={stage === stepAt("affected")}>
							Only web changed. No docs job today!
						</Say>
					</div>
				</SceneWithPanel>
			</div>
			<Terminal lines={lines} run={run} runs={runs} />
			<figcaption className="iso-legend">
				<span className="iso-keys">
					<Key color="var(--ws-built)">Built from scratch: the cold run took {ms(cold)}</Key>
					<Key color="var(--ws-local)">
						Local cache hit: off the laptop's own shelf, <code>.turbo/cache</code>, in {ms(warm)}
					</Key>
					<Key color="var(--ws-remote)">
						Remote cache hit: fetched by a fresh CI runner, in {ms(ci)}
					</Key>
				</span>
				<span className="iso-caption">
					Each box is one task's output, labelled with its hash. An empty outline marks a task{" "}
					<code>--affected</code> never scheduled.
				</span>
			</figcaption>
		</figure>
	);
}

const LINE_CLASS: Record<Line["kind"], string> = {
	command: "text-foreground",
	miss: "text-[var(--ws-built-line)]",
	local: "text-[var(--ws-local)]",
	remote: "text-[var(--ws-remote)]",
	log: "text-muted-foreground",
	total: "text-foreground",
	turbo: "font-bold text-foreground",
};

/** The real terminal output of the current run, with every run's time on its tab. */
function Terminal({
	lines,
	run,
	runs,
}: {
	lines: Line[];
	run: number;
	runs: { n: number; machine: string; ms: number; done: boolean }[];
}) {
	return (
		<div className="w-full overflow-hidden rounded-xl border bg-card text-left font-mono text-xs shadow-sm">
			<ol aria-label="Runs" className="flex border-b">
				{runs.map((r) => (
					<li
						aria-current={r.n === run ? "step" : undefined}
						className={`flex-1 px-2 py-1.5 ${r.n === run ? "bg-secondary font-semibold text-foreground" : "text-muted-foreground"}`}
						key={r.n}
					>
						Run {r.n} · {r.machine}
						{r.done ? ` · ${ms(r.ms)}` : ""}
					</li>
				))}
			</ol>
			<pre className="overflow-x-auto px-3 py-2 leading-5">
				{lines.map((line, i) => (
					<div className={LINE_CLASS[line.kind]} key={`${i}-${line.text}`}>
						{line.text}
					</div>
				))}
			</pre>
		</div>
	);
}
