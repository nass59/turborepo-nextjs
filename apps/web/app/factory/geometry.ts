import * as k from "@workspace/iso-kit";
import { STOPS, type StopId, when } from "@/lib/factory";
import type { PropId } from "@/lib/factory-library";

// The Factory floor, drawn once at module load. World units: x along the back wall, y toward the viewer, z up.
// The line is an L: Intake, Triage and the first Gate along the back, then Draft at the corner, and CI, the
// second Gate and Ship coming forward. The shelf at the line's end is main, the repo's main branch: each merged
// crate lands there, and a belt takes a copy of main into Vercel's truck. Retest's return belt carries
// Experiments from main back to CI.

export const W = 640;
export const H = 420;
const FLOOR = { x: -170, y: -112, w: 338, d: 208, r: 6 };
const WALL_H = 76; // tall enough for the day clock above the Report board
const BACK = FLOOR.y + 4; // the back wall's face
const BELT_Z = 12; // the belt's top
const BACK_ROW = { x: -156, y: -67, w: 183, d: 14, r: 1 }; // along x, to the corner
const LEG = { x: 13, y: -53, w: 14, d: 119, r: 1 }; // forward along y, to the shelf
const SHELF = { x: 8, y: 68, w: 150, d: 22, r: 1 };
// Ship's belt, from main's left end (the shelf) to the truck's open back.
const DISPATCH = { x: -75, y: 74, w: 83, d: 10, r: 1 };
const TRUCK = { x: -132, y: 66, w: 56, d: 26, r: 1.4 }; // the cargo box; the cab sits on its far side
// Retest's return belt, round the right of the floor: off the shelf's far end, back along the side, then
// across into the line just before CI. With the line it closes the loop.
const CHUTE = { x: 158, y: 74, w: 10, d: 10, r: 1 }; // along x, off the shelf
const UP = { x: 158, y: -45, w: 10, d: 119, r: 1 }; // along y, away from the viewer
const IN = { x: 27, y: -45, w: 131, d: 10, r: 1 }; // along x, into the line
const CRATE = 10;

export const P = k.fitProjection(
	[
		...k.boxCorners(FLOOR, -6, 0),
		[FLOOR.x, FLOOR.y, WALL_H],
		[FLOOR.x + FLOOR.w, FLOOR.y, WALL_H],
		[SHELF.x, SHELF.y + SHELF.d, 40],
	],
	W,
	H,
	{ pad: 4, azimuth: 36 },
);

export const at = (x: number, y: number, z: number) => k.iso([x, y, z], P);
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
const halo = (x: number, y: number, w: number, d: number) =>
	`<path class="iso-halo" d="${k.haloOf({ x, y, w, d, r: Math.min(w, d) / 2 }, 0, 0.1, P)}" style="filter:blur(3px)"/>`;
const text = (x: number, faceY: number, z: number, words: string, size: number, tone: k.Tone) =>
	k.faceTextSvg(k.sideMatrix([x, faceY], z, P, "left"), words, { size, tone, anchor: "middle" });
// The same on a face toward +x, the right-hand side as seen: the words run toward the back wall.
const textRight = (
	faceX: number,
	y: number,
	z: number,
	words: string,
	size: number,
	tone: k.Tone,
) =>
	k.faceTextSvg(k.sideMatrix([faceX, y], z, P, "right"), words, { size, tone, anchor: "middle" });

/** Where the crate waits at each Stop of the line, on Ship's belt, then round Retest's return belt. */
export const CRATE_AT: Partial<
	Record<StopId | "turn" | "load" | "dock" | "stock" | "chute" | "return" | "rejoin", k.Point3>
> = {
	intake: [-137, -60, BELT_Z],
	triage: [-92, -60, BELT_Z],
	confirm: [-66, -60, BELT_Z],
	draft: [20, -60, BELT_Z],
	ci: [20, -14, BELT_Z],
	merge: [20, 20, BELT_Z],
	ship: [20, 50, BELT_Z],
	turn: [20, 61, BELT_Z],
	load: [20, 79, BELT_Z], // main's left end, where the deploy copy sets off
	dock: [-70, 79, BELT_Z],
	stock: [140, 79, BELT_Z], // in main: the scene puts it in the shelf's next free slot
	chute: [163, 79, BELT_Z],
	return: [163, -40, BELT_Z],
	rejoin: [20, -40, BELT_Z],
};

/** The return belt's centre line, shelf to CI: the scene runs arrows along it. */
export const LOOP = k.onTop(
	[
		[146, 79],
		[163, 79],
		[163, -40],
		[29, -40],
	],
	BELT_Z + 0.3,
	P,
);

/** Where a pointer or a tap picks each Stop: the middle of its machine. */
export const PICK_AT: Record<StopId, k.Point3> = {
	intake: [-137, -60, 32],
	triage: [-92, -84, 18],
	confirm: [-34, -44, 16],
	draft: [18, -86, 24],
	ci: [43, -12, 18],
	merge: [50, 26, 16],
	ship: [-104, 79, 30],
	retest: [120, -40, 16],
	report: [110, BACK, 34],
};

/** The day clock on the back wall, above the Report board: its centre and radius. */
export const CLOCK = { x: 108, z: 64, r: 8 };
export const CLOCK_AT = k.sideMatrix([CLOCK.x, BACK + 1.4], CLOCK.z, P, "left");

/** Where a pointer or a tap picks each object of the library. */
export const PROP_AT: Record<PropId | "clock", k.Point3> = {
	skills: [-40, BACK, 36],
	rules: [32, BACK, 52],
	context: [-158, -16, 22],
	clock: [CLOCK.x, BACK, CLOCK.z],
};

/** A label plate on a face toward the viewer: the Stop's name and when it runs, engraved. */
function plate(id: StopId, x: number, faceY: number, z: number) {
	return plateOn("left", id, x, faceY, z);
}

/** The same plate on a face toward +x, centred on y. */
function plateRight(id: StopId, faceX: number, y: number, z: number) {
	return plateOn("right", id, faceX, y, z);
}

// left: a is the plate's centre x and b the face's y; right: a is the face's x and b the plate's centre y.
function plateOn(face: "left" | "right", id: StopId, a: number, b: number, z: number) {
	const s = STOPS.find((stop) => stop.id === id);

	if (!s) {
		return "";
	}

	const w = 24;
	const left = face === "left";
	const time = when(s).toUpperCase();
	const slab = left
		? { x: a - w / 2, y: b, w, d: 0.8, r: 0.3 }
		: { x: a, y: b - w / 2, w: 0.8, d: w, r: 0.3 };
	// A point on the plate's face, t along the way the words run.
	const on = (t: number, dz: number) =>
		left ? at(a + t, b + 0.8, z + dz) : at(a + 0.8, b - t, z + dz);
	const words = (dz: number, line: string, size: number) =>
		left
			? text(a, b + 0.8, z + dz, line, size, "mid")
			: textRight(a + 0.8, b, z + dz, line, size, "mid");

	return [
		S(k.slabOf(slab, z, 8, P, 2, 0.2), { tone: "hi" }),
		D([on(-w / 2 + 1.4, 6.6), on(w / 2 - 1.4, 6.6)], { size: 0.35 }),
		words(4.8, s.name.replace("Gate: ", "").toUpperCase(), 2.6),
		// Long times shrink to fit the plate: about 0.65 of the size per letter, a margin each side.
		words(1.5, time, Math.min(2.2, (w - 3) / (time.length * 0.65))),
	].join("");
}

function floor() {
	const out = [`<path class="iso-halo" d="${k.haloOf(FLOOR, -6, 6, P)}"/>`];
	out.push(S(k.slabOf(FLOOR, -6, 6, P, 6, 1), { tone: "mid" }));
	const tiles = [];

	for (let x = FLOOR.x + 24; x < FLOOR.x + FLOOR.w; x += 24) {
		tiles.push(k.lineOnTop([x, FLOOR.y + 4], [x, FLOOR.y + FLOOR.d], 0, P));
	}

	for (let y = FLOOR.y + 28; y < FLOOR.y + FLOOR.d; y += 24) {
		tiles.push(k.lineOnTop([FLOOR.x + 4, y], [FLOOR.x + FLOOR.w, y], 0, P));
	}

	out.push(L(tiles.join(""), { tone: "faint" }));
	// The back wall (the left side stays open, onto the line's start), a skirting line and a row of bolts along the top.
	out.push(box(FLOOR.x, FLOOR.y, FLOOR.w, 4, 0, WALL_H, "mid", 0.6));
	out.push(L(k.lineOnTop([FLOOR.x + 4, BACK], [FLOOR.x + FLOOR.w, BACK], 4, P), { tone: "lo" }));
	out.push(
		D(
			Array.from({ length: 8 }, (_, i) => at(FLOOR.x + 22 + i * 46, BACK, WALL_H - 5)),
			{ size: 0.5 },
		),
	);
	// The factory's sign, high on the wall above Triage, clear of Intake's feed pipes.
	const sign = { x: -130, y: BACK, w: 100, d: 1.4, r: 0.4 };
	out.push(S(k.slabOf(sign, 56, 11, P, 3, 0.3), { tone: "mid" }));
	out.push(text(sign.x + sign.w / 2, BACK + 1.4, 59.6, "HOW THIS SITE BUILDS ITSELF", 4.8, "mid"));
	// Safety lines painted on the floor along the line.
	out.push(
		L(
			k.onTop(
				[
					[BACK_ROW.x, BACK_ROW.y + BACK_ROW.d + 5],
					[LEG.x - 5, BACK_ROW.y + BACK_ROW.d + 5],
					[LEG.x - 5, SHELF.y - 2],
				],
				0,
				P,
			),
			{ tone: "lo" },
		),
	);

	return out.join("");
}

/** Learn: the lessons from both Gates, flowing back under the floor to Triage and Draft. */
export const LEARN = {
	toDraft: k.onTop(
		[
			[50, 26],
			[2, 26],
			[2, -44],
			[2, -74],
		],
		0,
		P,
	),
	toTriage: k.onTop(
		[
			[-34, -44],
			[-92, -44],
			[-92, -72],
		],
		0,
		P,
	),
};

function channel() {
	// A covered channel in the floor: a groove with a cover plate's two edges.
	const groove = LEARN.toDraft + LEARN.toTriage;

	return `<path class="iso-line" data-tone="lo" d="${groove}" style="stroke-width:3.2;stroke-linejoin:round;vector-effect:non-scaling-stroke"/>`;
}

function report() {
	// The gauge board on the back wall: four windows, each labelled. No numbers: the real ones are in the issue.
	const x0 = 56;
	const out = [box(x0, BACK, 104, 2, 16, 34, "mid", 0.5)];
	out.push(L(k.lineOnTop([x0 + 2, BACK + 2], [x0 + 102, BACK + 2], 46, P), { tone: "faint" }));
	["SOURCES", "DRAFTS", "RETESTS", "LEAD TIME"].forEach((label, i) => {
		const x = x0 + 6 + i * 25;
		out.push(
			S(k.slabOf({ x, y: BACK + 2, w: 18, d: 1, r: 0.6 }, 26, 13, P, 3, 0.3), { tone: "hi" }),
		);
		out.push(
			S(k.slabOf({ x: x + 2, y: BACK + 3, w: 14, d: 0.4, r: 0.4 }, 28, 9, P, 3), {
				tone: "lo",
				crease: "none",
			}),
		);
		out.push(text(x + 9, BACK + 2, 22.4, label, 2.2, "lo"));
		out.push(D([at(x + 1.2, BACK + 3, 37.8), at(x + 16.8, BACK + 3, 37.8)], { size: 0.3 }));
	});
	out.push(plate("report", x0 + 52, BACK + 2, 40.6));

	return out.join("");
}

function intakeBack() {
	// Three feed pipes from the wall, one per official feed, and the hopper's two back legs.
	const out: string[] = [];

	for (const i of [0, 1, 2]) {
		const x = -147 + i * 8;
		out.push(box(x - 1, BACK, 6, 2, 41, 6, "mid")); // wall collar
		out.push(box(x, BACK, 4, 40, 42, 4, "hi")); // the pipe, into the hopper's mouth
	}

	out.push(box(-151, -76, 3, 3, 0, 30), box(-126, -76, 3, 3, 0, 30));

	return out.join("");
}

function intakeFront() {
	// The hopper over the start of the belt: a funnel on four legs, with its throat just above the crate.
	const out = [box(-151, -47, 3, 3, 0, 30), box(-126, -47, 3, 3, 0, 30)];
	const hopper = { x: -152, y: -76, w: 30, d: 30, r: 1.4 };
	out.push(S(k.slabOf({ x: -144, y: -68, w: 14, d: 14, r: 1 }, 24, 6, P, 3, 0.4), { tone: "mid" }));
	out.push(S(k.slabOf(hopper, 30, 12, P, 3, 0.6), { tone: "mid" }));
	out.push(L(k.planOutline(k.insetPlan(hopper, 3), 42, P, 3), { tone: "lo" }));
	out.push(L(k.sideSeam(hopper, 36, P, 3), { tone: "faint" }));
	out.push(plate("intake", -137, hopper.y + hopper.d, 32));

	return out.join("");
}

const stampOf = (x: number, tone: k.Tone) =>
	S(k.cylinder(x, -83.5, 1, 21.6, 4, P, 10), { tone, crease: "none" }) +
	S(k.cylinder(x, -83.5, 1.8, 25.6, 2, P, 14, 0.5), { tone: "hi" });

/** Triage's "ready for an agent" stamp: the scene presses it on the crate's slip. */
export const TRIAGE_STAMP = stampOf(-103, "hi");

function triage() {
	// A sorting desk with three label stamps and a slip, and the sorting robot behind it.
	const desk = { x: -114, y: -92, w: 44, d: 20, r: 1 };
	const out = [halo(desk.x, desk.y, desk.w, desk.d)];
	const rx = -92;
	const ry = -100;
	out.push(
		S(k.cylinder(rx, ry, 5, 0, 3, P, 28, 0.5), { tone: "mid" }),
		S(k.cylinder(rx, ry, 1.8, 3, 14, P, 16), { tone: "mid", crease: "none" }),
		S(k.cylinder(rx, ry, 4.6, 17, 14, P, 28, 0.8), { tone: "hi" }),
		L(k.sideArc(rx, ry, 4.6, 26, P, 18), { tone: "faint" }),
		S(k.cylinder(rx, ry, 1.4, 31, 2, P, 12), { tone: "mid", crease: "none" }),
		S(k.cylinder(rx, ry, 3.8, 33, 7, P, 24, 1.1), { tone: "hi" }),
		L(k.sideArc(rx, ry, 3.8, 37, P, 14), { tone: "lit" }),
	);

	for (const dx of [-6, 6]) {
		out.push(S(k.cylinder(rx + dx, ry + 2, 1.2, 20, 9, P, 10), { tone: "mid", crease: "none" }));
	}

	out.push(S(k.slabOf(desk, 0, 18, P, 3, 0.6), { tone: "mid" }));
	out.push(L(k.sideSeam(desk, 12, P, 3), { tone: "faint" }));
	out.push(S(k.slabOf(k.insetPlan(desk, -1), 18, 2, P, 3, 0.4), { tone: "mid" }));
	// The three stamps: ready for an agent, needs more, not this time.
	[-106, -98, -90].forEach((x, i) => {
		out.push(S(k.slabOf({ x, y: -86, w: 6, d: 5, r: 0.5 }, 20, 1.6, P, 2, 0.2), { tone: "lo" }));

		if (i > 0) {
			out.push(stampOf(x + 3, "mid"));
		}
	});
	// A slip being read, and a tray of read ones.
	out.push(
		S(k.slabOf({ x: -84, y: -88, w: 10, d: 8, r: 0.3 }, 20, 0.4, P, 2), {
			tone: "hi",
			crease: "none",
		}),
	);
	out.push(
		L(k.lineOnTop([-82, -85], [-76, -85], 20.4, P) + k.lineOnTop([-82, -83], [-78, -83], 20.4, P), {
			tone: "faint",
		}),
	);
	out.push(plate("triage", -92, desk.y + desk.d, 10)); // high on the desk, above the belt

	return out.join("");
}

/** Draft's wrist and gripper, at the end of the boom: the scene works them over the crate. */
export const DRAFT_WRIST =
	S(k.cylinder(22, -64, 2, 34, 9, P, 14), { tone: "mid", crease: "none" }) +
	box(19, -66, 6, 4, 31, 3, "mid");

function draft() {
	// A workbench at the corner: a screen of code, and a robot arm reaching over the belt.
	const bench = { x: -6, y: -100, w: 50, d: 26, r: 1 };
	const out = [halo(bench.x, bench.y, bench.w, bench.d)];
	out.push(S(k.slabOf(bench, 0, 16, P, 3, 0.6), { tone: "mid" }));
	out.push(L(k.sideSeam(bench, 10, P, 3), { tone: "faint" }));
	out.push(S(k.slabOf(k.insetPlan(bench, -1), 16, 2, P, 3, 0.4), { tone: "mid" }));
	// The screen, on a stand at the bench's left.
	out.push(box(-1, -95, 4, 3, 18, 6, "mid"));
	out.push(
		S(k.slabOf({ x: -4, y: -95, w: 16, d: 1.4, r: 0.4 }, 24, 12, P, 2, 0.3), { tone: "mid" }),
	);
	const code = [];

	for (const [row, width] of [10, 7, 11, 5].entries()) {
		code.push(k.segment([-2, -93.6, 33 - row * 2.4], [-2 + width, -93.6, 33 - row * 2.4], P));
	}

	out.push(L(code.join(""), { tone: "lit", free: true }));
	// The arm: a turntable, a column, a boom out over the belt and a gripper.
	const ax = 22;
	const ay = -86;
	out.push(S(k.cylinder(ax, ay, 6, 18, 3, P, 28, 0.6), { tone: "mid" }));
	out.push(L(k.ring(ax, ay, 4.6, 21, P, 28), { tone: "faint" }));
	out.push(S(k.cylinder(ax, ay, 2.6, 21, 20, P, 18), { tone: "hi", crease: "none" }));
	out.push(S(k.cylinder(ax, ay, 3.4, 41, 4, P, 20, 0.6), { tone: "mid" }));
	out.push(box(ax - 1.6, ay, 3.2, 22, 41.5, 3, "hi"));
	out.push(D([at(ax, ay, 45), at(ax, ay + 22, 44.5)], { size: 0.45 }));
	out.push(plate("draft", 31, bench.y + bench.d, 7)); // right of the belt's corner, so it stays in view

	return out.join("");
}

/** A belt on legs, in straight runs: each run's rollers cross the way it goes. */
function conveyor(runs: [k.Plan, "x" | "y"][]) {
	const out: string[] = [];
	const rollers = [];

	for (const [plan, along] of runs) {
		const long = along === "x" ? plan.w : plan.d;

		for (let t = 4; t < long - 2; t += 26) {
			const [x, y] = along === "x" ? [plan.x + t, plan.y] : [plan.x, plan.y + t];
			const [x2, y2] = along === "x" ? [x, plan.y + plan.d - 2] : [plan.x + plan.w - 2, y];
			out.push(
				box(x, y, 2, 2, 0, BELT_Z - 3, "lo", 0.2),
				box(x2, y2, 2, 2, 0, BELT_Z - 3, "lo", 0.2),
			);
		}

		for (let t = 2; t < long - 1; t += 4) {
			rollers.push(
				along === "x"
					? k.lineOnTop([plan.x + t, plan.y + 1.5], [plan.x + t, plan.y + plan.d - 1.5], BELT_Z, P)
					: k.lineOnTop([plan.x + 1.5, plan.y + t], [plan.x + plan.w - 1.5, plan.y + t], BELT_Z, P),
			);
		}
	}

	for (const [plan] of runs) {
		out.push(S(k.slabOf(plan, BELT_Z - 3, 3, P, 3, 0.3), { tone: "mid" }));
	}

	out.push(L(rollers.join(""), { tone: "faint" }));

	return out.join("");
}

function returnBelt() {
	// Retest's belt, a plate under its run into the line.
	return (
		conveyor([
			[IN, "x"],
			[UP, "y"],
			[CHUTE, "x"],
		]) + plate("retest", 100, IN.y + IN.d, 1)
	);
}

function truck() {
	// Vercel's truck, backed up to Ship's belt: a cargo box open at the back, a cab, wheels and a sign.
	const cab = { x: TRUCK.x - 22, y: TRUCK.y + 2, w: 22, d: 22, r: 2 };
	const out = [halo(cab.x, TRUCK.y, TRUCK.w + cab.w, TRUCK.d)];

	for (const x of [cab.x + 6, TRUCK.x + 8, TRUCK.x + 38]) {
		out.push(box(x, TRUCK.y - 1, 10, 3, 0, 8, "lo", 0.4));
	}

	out.push(S(k.slabOf(cab, 6, 22, P, 4, 0.8), { tone: "mid" }));
	out.push(box(cab.x + 4, cab.y + cab.d, 14, 0.6, 18, 7, "lo", 0.2)); // the side window
	out.push(S(k.slabOf(TRUCK, 6, 30, P, 3, 0.6), { tone: "mid" }));
	out.push(L(k.sideSeam(TRUCK, 32, P, 3), { tone: "faint" }));
	out.push(box(TRUCK.x + TRUCK.w - 0.6, TRUCK.y + 3, 1, TRUCK.d - 6, 8, 25, "lo", 0.2)); // the open back
	out.push(text(TRUCK.x + TRUCK.w / 2, TRUCK.y + TRUCK.d, 22, "TO THE SITE", 4, "mid"));
	out.push(text(TRUCK.x + TRUCK.w / 2, TRUCK.y + TRUCK.d, 16, "ON EVERY MERGE", 2.4, "lo"));

	for (const x of [cab.x + 6, TRUCK.x + 8, TRUCK.x + 38]) {
		out.push(box(x, TRUCK.y + TRUCK.d - 2, 10, 3, 0, 8, "lo", 0.4));
	}

	return out.join("");
}

function belt() {
	// The conveyor: a frame on legs, a belt with roller seams, and side rails.
	const out: string[] = [];
	const legs: [number, number][] = [];

	for (let x = BACK_ROW.x + 4; x < LEG.x; x += 26) {
		legs.push([x, BACK_ROW.y], [x, BACK_ROW.y + BACK_ROW.d - 2]);
	}

	for (let y = LEG.y + 14; y < LEG.y + LEG.d; y += 26) {
		legs.push([LEG.x, y], [LEG.x + LEG.w - 2, y]);
	}

	for (const [x, y] of legs) {
		out.push(box(x, y, 2, 2, 0, BELT_Z - 3, "lo", 0.2));
	}

	for (const plan of [BACK_ROW, LEG]) {
		out.push(S(k.slabOf(plan, BELT_Z - 3, 3, P, 3, 0.3), { tone: "mid" }));
	}

	const rollers = [];

	for (let x = BACK_ROW.x + 3; x < BACK_ROW.x + BACK_ROW.w - 2; x += 4) {
		rollers.push(k.lineOnTop([x, BACK_ROW.y + 1.5], [x, BACK_ROW.y + BACK_ROW.d - 1.5], BELT_Z, P));
	}

	for (let y = LEG.y + 2; y < LEG.y + LEG.d - 2; y += 4) {
		rollers.push(k.lineOnTop([LEG.x + 1.5, y], [LEG.x + LEG.w - 1.5, y], BELT_Z, P));
	}

	out.push(L(rollers.join(""), { tone: "faint" }));

	return out.join("");
}

function gatePost(x: number, y: number) {
	return [
		S(k.cylinder(x, y, 3, 0, 2, P, 20, 0.4), { tone: "mid" }),
		S(k.cylinder(x, y, 1.6, 2, 20, P, 14), { tone: "mid", crease: "none" }),
		S(k.slabOf({ x: x - 3, y: y - 3, w: 6, d: 6, r: 0.8 }, 22, 4, P, 3, 0.4), { tone: "hi" }),
	].join("");
}

/** The barrier arms, closed (across the belt) and open (straight up), for both Gates. */
export const ARMS = {
	confirm: {
		closed: box(-53, -73, 2, 24, 23, 2, "hi") + D([at(-52, -51, 25)], { size: 0.4 }),
		open: box(-53, -75, 2, 2, 26, 22, "hi"),
	},
	merge: {
		closed: box(5, 31, 26, 2, 23, 2, "hi") + D([at(29, 32, 25)], { size: 0.4 }),
		open: box(5, 31, 2, 2, 26, 22, "hi"),
	},
};

function you(x: number, y: number) {
	// The maintainer: shoes, legs, a coat, an arm holding the stamp out, and a head.
	const out = [halo(x - 6, y - 4, 12, 8)];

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
	out.push(S(k.cylinder(x - 6.2, y, 1.3, 19, 12, P, 12), { tone: "mid", crease: "none" }));
	out.push(S(k.cylinder(x + 6.2, y - 1, 1.3, 22, 9, P, 12), { tone: "mid", crease: "none" }));
	out.push(S(k.cylinder(x + 6.2, y - 1, 2, 19, 3, P, 14, 0.4), { tone: "hi" })); // the stamp
	out.push(S(k.cylinder(x, y, 1.4, 32, 1.6, P, 12), { tone: "mid", crease: "none" }));
	out.push(S(k.cylinder(x, y, 3.4, 33.6, 7, P, 28, 1.4), { tone: "hi" }));
	out.push(S(k.cylinder(x, y + 0.6, 3.6, 39.2, 2.2, P, 28, 1.1), { tone: "lo" }));

	return out.join("");
}

function ciBack() {
	// The hood's inner post, behind the belt.
	return box(5, -19, 4, 6, 0, 30, "mid");
}

function ciFront() {
	// The test cabinet beside the belt: a door with vents, a lamp row, and the hood over the belt.
	const cab = { x: 31, y: -28, w: 24, d: 30, r: 1 };
	const out = [halo(cab.x, cab.y, cab.w, cab.d)];
	out.push(S(k.slabOf(cab, 0, 34, P, 3, 0.6), { tone: "mid" }));
	out.push(L(k.sideSeam(cab, 30, P, 3), { tone: "faint" }));
	const vents = [];

	for (let z = 6; z < 14; z += 2) {
		vents.push(k.segment([cab.x + cab.w, cab.y + 6, z], [cab.x + cab.w, cab.y + 24, z], P));
	}

	out.push(L(vents.join(""), { tone: "lo" }));
	out.push(box(5, -19, 30, 6, 30, 4, "mid"));
	out.push(S(k.slabOf({ x: 16, y: -18, w: 8, d: 4, r: 0.5 }, 27, 3, P, 2, 0.3), { tone: "hi" }));
	// On the side toward the back, where you at the merge Gate don't stand in front of it.
	out.push(plateRight("ci", cab.x + cab.w, cab.y + cab.d / 2, 20));

	return out.join("");
}

/** The CI lamps on the cabinet's front, one per check: lint, types, tests, the browser. */
export const LAMPS = [35, 40.5, 46, 51.5].map((x) => at(x, 2, 29.5));

function shipBack() {
	return box(6, 46, 4, 6, 0, 30, "mid");
}

function shipFront() {
	// The loading door over the end of the line, rolled up, and its outer post.
	const out = [box(30, 46, 4, 6, 0, 30, "mid")];
	out.push(box(5, 45, 30, 8, 30, 6, "mid", 0.5));
	out.push(S(k.slabOf({ x: 7, y: 46.5, w: 26, d: 5, r: 2.4 }, 36, 5, P, 6, 0.4), { tone: "hi" }));
	out.push(L(k.sideSeam({ x: 7, y: 46.5, w: 26, d: 5, r: 2.4 }, 38.5, P, 6), { tone: "faint" }));
	out.push(text(20, 53, 31.6, "SHIP  ON EVERY MERGE", 1.9, "lo"));

	return out.join("");
}

/** The beacon on Ship's lintel, off and on. */
const lamp = (x: number, y: number, z: number) => (on: boolean) =>
	S(k.cylinder(x, y, 1.6, z, 0.8, P, 16, 0.2), { tone: "mid" }) +
	S(k.cylinder(x, y, 1.2, z + 0.8, 2, P, 16, 0.5), { tone: on ? "hi" : "lo", lit: on });
const beacon = lamp(30, 49, 41);
export const LAMP = {
	ship: { off: beacon(false), on: beacon(true) },
};

/** How many crates the shelf holds. */
export const SHELF_SLOTS = 11;

function shelf(count: number) {
	// The shelf of live Experiments: two decks on posts, one crate per Experiment on the site.
	const out = [halo(SHELF.x, SHELF.y, SHELF.w, SHELF.d)];
	const posts = [SHELF.x, SHELF.x + SHELF.w - 2];
	out.push(S(k.slabOf(SHELF, 0, 1.5, P, 3, 0.3), { tone: "mid" }));

	for (const x of posts) {
		out.push(box(x, SHELF.y, 2, 2, 0, BELT_Z - 1.5, "mid"));
	}

	// ponytail: 11 slots (6 below, 5 on top next to the new one's); the scene counts the rest as "+n more".
	const slots: k.Point3[] = [
		...[20, 44, 68, 92, 116, 140].map((x): k.Point3 => [x, 79, 1.5]),
		...[44, 68, 92, 116, 140].map((x): k.Point3 => [x, 79, BELT_Z]),
	];
	// The top deck fills first, beside the slot the new crate lands in, so the live ones are in view.
	const filled = [...slots.slice(6), ...slots.slice(0, 6)].slice(0, count);
	out.push(...filled.filter(([, , z]) => z < BELT_Z).map(crateOnShelf));

	for (const x of posts) {
		out.push(box(x, SHELF.y + SHELF.d - 2, 2, 2, 0, BELT_Z - 1.5, "mid"));
	}

	out.push(S(k.slabOf(SHELF, BELT_Z - 1.5, 1.5, P, 3, 0.3), { tone: "mid" }));
	// The board over it: main, a branch line with a commit dot over each Experiment.
	// It stands over the shelf's right part, clear of Ship's gate at the line's end.
	const board = { x: 88, y: SHELF.y + 10, w: SHELF.x + SHELF.w - 88, d: 1.4, r: 0.4 };
	out.push(box(board.x, board.y, 2, 1.4, BELT_Z, 28, "mid"));
	out.push(box(board.x + board.w - 2, board.y, 2, 1.4, BELT_Z, 28, "mid"));
	out.push(S(k.slabOf(board, 30, 14, P, 3, 0.3), { tone: "mid" }));
	const face = board.y + board.d;
	out.push(text(board.x + board.w - 18, face, 34.4, "MAIN", 6, "mid"));
	out.push(
		L(k.segment([board.x + 6, face, 37], [board.x + board.w - 34, face, 37], P), { tone: "mid" }),
	);
	out.push(
		D(
			Array.from({ length: Math.min(count, 5) }, (_, i) => at(board.x + 10 + i * 7, face, 37)),
			{ size: 1.2 },
		),
	);

	return out.join("");
}

/** The crates on the shelf's top deck, left to right: the scene draws them, so Retest can take the last. */
export const topCrates = (count: number) =>
	[44, 68, 92, 116, 140].slice(0, count).map((x) => ({ x, svg: crateOnShelf([x, 79, BELT_Z]) }));

function crateOnShelf([x, y, z]: k.Point3) {
	const c = CRATE / 2;
	const h = z < BELT_Z ? 8 : 9; // the lower deck leaves room for 8

	return [
		S(k.slabOf({ x: x - c, y: y - c, w: CRATE, d: CRATE, r: 0.6 }, z, h, P, 3, 0.4), {
			tone: "hi",
		}),
		L(k.lineOnTop([x - c + 2, y], [x + c - 2, y], z + h, P), { tone: "faint" }),
	].join("");
}

/** The crate on the line, built at the intake and moved along the line. Before Draft it's a Source, after it a draft. */
function crate(kind: "source" | "draft") {
	const [x, y, z] = CRATE_AT.intake ?? [0, 0, 0];
	const c = CRATE / 2;
	const plan = { x: x - c, y: y - c, w: CRATE, d: CRATE, r: 0.6 };
	const out = [S(k.slabOf(plan, z, 9, P, 3, 0.5), { tone: "hi" })];

	if (kind === "source") {
		// A slip on top: the release note it came from.
		out.push(
			S(k.slabOf({ x: x - 3, y: y - 2, w: 6, d: 4, r: 0.3 }, z + 9, 0.3, P, 2), {
				tone: "hi",
				crease: "none",
			}),
		);
		out.push(L(k.lineOnTop([x - 2, y], [x + 2, y], z + 9.3, P), { tone: "mid", free: true }));
	} else {
		// Wrapped and strapped: the pull request, ready for review.
		out.push(L(k.sideSeam(plan, z + 4.5, P, 3), { tone: "mid" }));
		out.push(L(k.lineOnTop([x, y - c], [x, y + c], z + 9, P), { tone: "mid" }));
	}

	return out.join("");
}

function binders(count: number) {
	// The skills: a wall shelf of binders between Triage and Draft, one per skill in .claude/skills.
	const out = [box(-62, BACK, 2, 6, 23, 5, "mid"), box(-20, BACK, 2, 6, 23, 5, "mid")];
	out.push(box(-66, BACK, 52, 8, 28, 1.6, "mid", 0.3));
	out.push(text(-36, BACK, 43, "SKILLS", 3.4, "mid"));

	for (let i = 0; i < count; i++) {
		const x = -63 + i * 6.6;
		const h = 10 + (i % 3);
		out.push(box(x, BACK + 1, 5.4, 6, 29.6, h, i % 2 ? "mid" : "hi", 0.3));
		out.push(
			L(k.segment([x + 2.7, BACK + 7, 31.6], [x + 2.7, BACK + 7, 29.6 + h - 3], P), {
				tone: "faint",
			}),
		);
		out.push(D([at(x + 2.7, BACK + 7, 29.6 + h - 1.6)], { size: 0.4 }));
	}

	return out.join("");
}

function poster(lines: number) {
	// The rules: a poster above Draft's bench, one printed line per section of the code standards.
	const out = [box(14, BACK, 36, 1, 40, 22, "hi", 0.2)];
	out.push(text(32, BACK + 1, 57.6, "RULES", 3.4, "mid"));
	const rows = [];

	for (let i = 0; i < lines; i++) {
		const z = 54 - i * 1.9;
		rows.push(k.segment([18.5, BACK + 1, z], [18.5 + 14 + ((i * 7) % 11), BACK + 1, z], P));
	}

	out.push(L(rows.join(""), { tone: "lo", free: true }));
	out.push(
		D(
			Array.from({ length: lines }, (_, i) => at(16.6, BACK + 1, 54 - i * 1.9)),
			{ size: 0.3 },
		),
	);
	out.push(D([at(15.4, BACK + 1, 60.8), at(48.6, BACK + 1, 60.8)], { size: 0.4 }));

	return out.join("");
}

function cabinet() {
	// The context: a filing cabinet in the open front corner, clear of Intake, CONTEXT.md lying on top.
	const plan = { x: -166, y: -24, w: 16, d: 16, r: 0.8 };
	// Its drawers face +x, into the room.
	const front = plan.x + plan.w;
	const out = [
		halo(plan.x, plan.y, plan.w, plan.d),
		S(k.slabOf(plan, 0, 30, P, 3, 0.5), { tone: "mid" }),
	];
	out.push(
		L(
			k.segment([front, plan.y + 1, 10], [front, plan.y + 15, 10], P) +
				k.segment([front, plan.y + 1, 20], [front, plan.y + 15, 20], P),
			{ tone: "lo" },
		),
	);

	for (const z of [4, 14, 24]) {
		out.push(box(front, plan.y + 6, 1, 4, z, 1.4, "hi", 0.2));
	}

	out.push(
		textRight(front + 0.2, plan.y + 8, 27.2, "CONTEXT", 1.8, "lo"),
		textRight(front + 0.2, plan.y + 8, 17.2, "DECISIONS", 1.8, "lo"),
	);
	const doc = { x: plan.x + 3, y: plan.y + 4, w: 10, d: 8, r: 0.4 };
	out.push(S(k.slabOf(doc, 30, 1.6, P, 2, 0.2), { tone: "hi" }));
	out.push(L(k.sideSeam(doc, 30.8, P, 2), { tone: "faint" }));

	return out.join("");
}

function clockBack() {
	// The day clock's case on the wall; the scene draws its face and its hand at the time of day.
	return box(
		CLOCK.x - CLOCK.r - 1.5,
		BACK,
		(CLOCK.r + 1.5) * 2,
		1.4,
		CLOCK.z - CLOCK.r - 1.5,
		(CLOCK.r + 1.5) * 2,
		"mid",
		0.4,
	);
}

// Each machine wears the colour of what runs it: GitHub Actions, Claude, you, or the library the agents read.
// The belts and the shelf stay plain.
const tint = (who: "gh" | "claude" | "you" | "lib" | "vercel", svg: string) =>
	`<g class="fx-${who}">${svg}</g>`;

export const art = (experiments: number, skills: number, rules: number) => ({
	under: floor() + channel(),
	back:
		tint("gh", report()) +
		clockBack() +
		tint("lib", binders(skills) + poster(rules)) +
		tint("gh", intakeBack()) +
		tint("claude", triage() + draft()) +
		tint("gh", ciBack()) +
		tint("vercel", shipBack() + truck()) +
		gatePost(-52, -74) +
		gatePost(6, 32) +
		tint("gh", returnBelt()) +
		belt() +
		conveyor([[DISPATCH, "x"]]) +
		shelf(experiments),
	crate: { source: crate("source"), draft: crate("draft") },
	front:
		tint("lib", cabinet()) + tint("gh", intakeFront() + ciFront()) + tint("vercel", shipFront()),
	you: { confirm: tint("you", you(-34, -44)), merge: tint("you", you(50, 26)) },
	top: topCrates(experiments),
});
