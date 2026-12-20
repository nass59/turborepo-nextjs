import * as k from "@workspace/iso-kit";
import { roomNo, STOPS, type StopId, when } from "@/lib/factory";
import type { PropId } from "@/lib/factory";

// The Factory floor, drawn once at module load. World units: x along the line, y toward the viewer, z up.
// Two rows of rooms face each other across an aisle. The far row is the line, one room per Station, along
// one straight belt: Intake, Triage, the confirm Gate in the doorway, Draft, CI, the merge Gate, Ship.
// The line turns down into main, the stockroom, and a belt takes a copy of main to Vercel's truck outside.
// The near row holds what runs beside the line: the library the agents read, Report, Retest and main.
// Retest's belt runs back along the aisle from main into CI. Each Station's room has its own washed floor
// colour and its number painted on it; the storerooms stay concrete.

export const W = 960;
export const H = 400;

type Room = k.Plan & { id: StopId | "main" | "library" };
const FAR = { y: -120, d: 76 }; // the line's rooms, deep enough for their machines and the details behind them
const NEAR = { y: 36, d: 44 }; // the rooms beside it
const BACK = FAR.y; // the back wall's face
const WALL_H = 60;
const BELT_Z = 12; // the belts' top
const room = (id: Room["id"], x: number, w: number, row: { y: number; d: number }): Room => ({
	id,
	x,
	y: row.y,
	w,
	d: row.d,
	r: 0.6,
});

/** Every room, line first. Each Gate stands in the doorway between two line rooms. */
const ROOMS: Room[] = [
	room("intake", 0, 80, FAR),
	room("triage", 84, 80, FAR),
	room("draft", 190, 80, FAR),
	room("ci", 274, 80, FAR),
	room("ship", 380, 80, FAR),
	room("library", 0, 128, NEAR),
	room("report", 132, 136, NEAR),
	room("retest", 272, 80, NEAR),
	room("main", 356, 104, NEAR),
];
function roomOf(id: Room["id"]): Room {
	const found = ROOMS.find((r) => r.id === id);

	if (!found) {
		throw new Error(`No room "${id}" on the floor`);
	}

	return found;
}

const GATE_X = { confirm: 177, merge: 367 };
// The machines were drawn for narrower rooms: each room's are moved whole, to sit in the middle of its room.
const SHIFT = { intake: 8, triage: 24, draft: 48, ci: 64, ship: 88, report: 52 };

const FLOOR = { x: -14, y: -124, w: 480, d: 208, r: 6 };
const LINE = { x: -10, y: -40, w: 460, d: 12, r: 1 }; // the line's belt, past Ship to the corner
const DOWN = { x: 438, y: -28, w: 12, d: 76, r: 1 }; // from the corner across the aisle into main
// Retest's belt is an L: off the left end of main's shelf into the Retest room, where it stops, then one
// turn and straight up across the aisle into the line at CI.
const CROSS = { x: 308, y: -28, w: 12, d: 81, r: 1 }; // from the corner up to the line, under CI
const RETURN = { x: 308, y: 53, w: 60, d: 10, r: 1 }; // from the shelf's left end, level with it, to the corner
const SHELF = { x: 368, y: 51, w: 62, d: 14, r: 1 };
const DISPATCH = { x: 430, y: 53, w: 44, d: 10, r: 1 }; // main's right end to the truck's open back
const TRUCK = { x: 474, y: 45, w: 56, d: 26, r: 1.4 }; // the cargo box; the cab sits past it
const CRATE = 10;
const LINE_Y = LINE.y + LINE.d / 2;
const RETURN_Y = RETURN.y + RETURN.d / 2;
const SHELF_Y = SHELF.y + SHELF.d / 2;

export const P = k.fitProjection(
	[
		...k.boxCorners(FLOOR, -6, 0),
		[FLOOR.x, FLOOR.y, WALL_H],
		[FLOOR.x + FLOOR.w, FLOOR.y, WALL_H],
		[TRUCK.x + TRUCK.w + 22, TRUCK.y + TRUCK.d, 36],
	],
	W,
	H,
	{ pad: 6, azimuth: 70 },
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
const painted = (x: number, y: number, words: string, size: number, tone: k.Tone) =>
	k.faceTextSvg(k.topMatrix([x, y], 0.7, P), words, { size, tone, anchor: "middle" });

// The machines kept from the first floor were drawn at their old places: move them, whole, into their rooms.
// Projection is affine, so a world move is one screen translate, and a uniform scale about a point is too.
const moved = (by: k.Point3, svg: string) => `<g transform="${k.translateAlong(P, by)}">${svg}</g>`;
const shift = (dx: number, svg: string) => moved([dx, 0, 0], svg);
const OLD_BACK = -108; // the first floor's back wall, where the library and Report hung
function placed(from: k.Point3, to: k.Point3, scale: number, svg: string) {
	const [fx, fy] = at(...from);
	const [tx, ty] = at(...to);

	return `<g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${scale}) translate(${(-fx).toFixed(2)} ${(-fy).toFixed(2)})">${svg}</g>`;
}

const INTAKE_BY: k.Point3 = [169, 26, 0];
const TRIAGE_BY: k.Point3 = [192, 26, 0];
const DRAFT_BY: k.Point3 = [162, 26, 0];

/** Where the crate waits at each Stop of the line, then into main, then round Retest's belt. */
// Every place has a point: Retest and Report's rooms have none, as the crate never stops there.
export const CRATE_AT: Record<
	| Exclude<StopId, "retest" | "report">
	| "corner"
	| "turn"
	| "load"
	| "dock"
	| "stock"
	| "chute"
	| "return"
	| "bend",
	k.Point3
> = {
	intake: [40, LINE_Y, BELT_Z],
	triage: [124, LINE_Y, BELT_Z],
	confirm: [GATE_X.confirm, LINE_Y, BELT_Z],
	draft: [230, LINE_Y, BELT_Z],
	ci: [314, LINE_Y, BELT_Z],
	merge: [GATE_X.merge, LINE_Y, BELT_Z],
	ship: [420, LINE_Y, BELT_Z],
	corner: [444, LINE_Y, BELT_Z],
	turn: [444, DOWN.y + DOWN.d - 4, BELT_Z],
	load: [DISPATCH.x + 4, SHELF_Y, BELT_Z], // main's right end, where the deploy copy sets off
	dock: [TRUCK.x + 4, SHELF_Y, BELT_Z],
	stock: [417, SHELF_Y, BELT_Z], // in main: the scene puts it in the shelf's next free slot
	chute: [RETURN.x + RETURN.w - 5, RETURN_Y, BELT_Z], // off the shelf's left end, onto Retest's belt
	return: [343, RETURN_Y, BELT_Z], // in the Retest room, by its hood, where the frameworks are updated
	bend: [314, RETURN_Y, BELT_Z], // the L's corner, to cross the aisle
};

/** Retest's belt's centre line, main to CI: the scene runs arrows along it. */
export const LOOP = k.onTop(
	[
		[RETURN.x + RETURN.w, RETURN_Y],
		[314, RETURN_Y],
		[314, LINE.y + LINE.d],
	],
	BELT_Z + 0.3,
	P,
);

/** Where a pointer or a tap picks each Stop: the middle of its machine. */
export const PICK_AT: Record<StopId, k.Point3> = {
	intake: [40, -40, 30],
	triage: [124, -66, 18],
	confirm: [GATE_X.confirm, -60, 16],
	draft: [230, -64, 24],
	ci: [314, -60, 20],
	merge: [GATE_X.merge, -60, 16],
	ship: [420, LINE_Y, 30],
	retest: [343, RETURN_Y, 22],
	report: [200, 42, 18],
};

/** Where the camera looks for each Station, Gate and storeroom: the middle of its room. */
export const LOOK_AT: Record<Room["id"] | "confirm" | "merge", k.Point3> = {
	// as: fromEntries types its keys as string; ROOMS has one entry per room id.
	...(Object.fromEntries(ROOMS.map((r) => [r.id, [r.x + r.w / 2, r.y + r.d / 2, 8]])) as Record<
		Room["id"],
		k.Point3
	>),
	confirm: [GATE_X.confirm, -60, 8],
	merge: [GATE_X.merge, -60, 8],
};

/** The day clock on the back wall, above the merge Gate's doorway: its centre and radius. */
export const CLOCK = { x: GATE_X.merge, z: 44, r: 8 };
export const CLOCK_AT = k.sideMatrix([CLOCK.x, BACK + 1.4], CLOCK.z, P, "left");

/** Where a pointer or a tap picks each object of the library. */
export const PROP_AT: Record<PropId | "clock", k.Point3> = {
	skills: [30, 42, 14],
	rules: [76, 39, 14],
	context: [10, 68, 16],
	clock: [CLOCK.x, BACK, CLOCK.z],
};

/** A room's sign: its number and name, and when it runs, engraved on a plate facing the viewer. */
function sign(id: StopId, x: number, faceY: number, z: number, posts: boolean) {
	const s = STOPS.find((stop) => stop.id === id);

	if (!s) {
		return "";
	}

	const w = 24;
	const time = when(s).toUpperCase();
	const on = (t: number, dz: number) => at(x + t, faceY + 0.8, z + dz);
	const out = posts
		? [box(x - w / 2 + 1, faceY, 1, 0.8, 0, z), box(x + w / 2 - 2, faceY, 1, 0.8, 0, z)]
		: [];

	out.push(
		S(k.slabOf({ x: x - w / 2, y: faceY, w, d: 0.8, r: 0.3 }, z, 8, P, 2, 0.2), { tone: "hi" }),
		D([on(-w / 2 + 1.4, 6.6), on(w / 2 - 1.4, 6.6)], { size: 0.35 }),
		text(x, faceY + 0.8, z + 4.8, `${roomNo(id)} ${s.name.toUpperCase()}`, 2.6, "mid"),
		// Long times shrink to fit the plate: about 0.65 of the size per letter, a margin each side.
		text(x, faceY + 0.8, z + 1.5, time, Math.min(2.2, (w - 3) / (time.length * 0.65)), "mid"),
	);

	return out.join("");
}

/** A see-through mesh fence from a to b on the floor: posts, a top rail and the crossed wire between. */
function fence([x0, y0]: k.Plane, [x1, y1]: k.Plane, h: number) {
	const len = Math.hypot(x1 - x0, y1 - y0);
	const p = (u: number, v: number): k.Point3 => [
		x0 + ((x1 - x0) * u) / len,
		y0 + ((y1 - y0) * u) / len,
		v,
	];
	const wire = [];

	// Both diagonals, every 4 units, clipped to the panel.
	for (let c = -h; c < len; c += 4) {
		wire.push(
			k.segment(
				p(Math.max(c, 0), Math.max(-c, 0)),
				p(Math.min(c + h, len), Math.min(len - c, h)),
				P,
			),
			k.segment(
				p(Math.max(c, 0), Math.min(h + c, h)),
				p(Math.min(c + h, len), Math.max(c + h - len, 0)),
				P,
			),
		);
	}

	const posts = [];

	for (let u = 0; u <= len + 0.1; u += len / Math.max(1, Math.round(len / 16))) {
		posts.push(k.segment(p(u, 0), p(u, h + 1), P));
	}

	return (
		L(wire.join(""), { tone: "faint" }) +
		L(posts.join("") + k.segment(p(0, h + 1), p(len, h + 1), P), { tone: "mid" })
	);
}

/** Yellow-and-black hazard stripes painted along a room's edge, from a to b at y. */
function hazard(x0: number, x1: number, y: number) {
	const stripes = [];

	for (let x = x0 + 1; x < x1 - 2; x += 3) {
		stripes.push(k.lineOnTop([x, y + 2], [x + 2, y], 0.7, P));
	}

	return L(stripes.join(""), { tone: "lo" });
}

/** A stack light on a pole in a room's corner: red, amber and green. The scene lights the busy room's green. */
function stackLight(id: Room["id"], x: number, y: number, h: number) {
	return `<g data-room="${id}">${[
		S(k.cylinder(x, y, 1.6, 0, 1, P, 14, 0.3), { tone: "mid" }),
		S(k.cylinder(x, y, 0.5, 1, h, P, 8), { tone: "mid", crease: "none" }),
		`<g class="fx-red">${S(k.cylinder(x, y, 1.2, h + 1, 2, P, 14), { tone: "mid", crease: "none" })}</g>`,
		`<g class="fx-amber">${S(k.cylinder(x, y, 1.2, h + 3, 2, P, 14), { tone: "mid", crease: "none" })}</g>`,
		`<g class="fx-green">${S(k.cylinder(x, y, 1.2, h + 5, 2, P, 14, 0.4), { tone: "mid", crease: "none" })}</g>`,
	].join("")}</g>`;
}

function floor() {
	const out = [`<path class="iso-halo" d="${k.haloOf(FLOOR, -6, 6, P)}"/>`];
	out.push(S(k.slabOf(FLOOR, -6, 6, P, 6, 1), { tone: "mid" }));
	// The aisle: a lane line each side and arrows the way the line runs.
	out.push(
		L(
			k.lineOnTop(
				[FLOOR.x + 4, LINE.y + LINE.d + 3],
				[FLOOR.x + FLOOR.w - 4, LINE.y + LINE.d + 3],
				0,
				P,
			) + k.lineOnTop([FLOOR.x + 4, NEAR.y - 3], [FLOOR.x + FLOOR.w - 4, NEAR.y - 3], 0, P),
			{ tone: "lo" },
		),
	);
	const arrows = [];

	for (let x = 20; x < 300; x += 48) {
		const y = (LINE.y + LINE.d + NEAR.y) / 2;
		arrows.push(
			k.onTop(
				[
					[x, y - 3],
					[x + 5, y],
					[x, y + 3],
				],
				0,
				P,
			),
		);
	}

	out.push(L(arrows.join(""), { tone: "lo" }));

	// The rooms: a washed floor in the room's colour, its number painted on it, and stripes on its open edge.
	for (const r of ROOMS) {
		const no = r.id === "main" || r.id === "library" ? null : roomNo(r.id);
		const far = r.y === FAR.y;
		const paint = no ? `fx-floor fx-room-${no}` : "fx-store";
		const words = [];

		if (far) {
			words.push(painted(r.x + r.w / 2, r.y + 14, no ?? "", 12, "mid"));
			words.push(
				painted(
					r.x + r.w / 2,
					r.y + 19,
					(STOPS.find((s) => s.id === r.id)?.name ?? "").toUpperCase(),
					3.6,
					"mid",
				),
			);
		} else {
			const name = no ? (STOPS.find((s) => s.id === r.id)?.name ?? "") : r.id;
			words.push(
				painted(
					r.x + r.w / 2 + (no ? 18 : 0),
					r.y + r.d - 4,
					`${no ? `${no} ` : ""}${name.toUpperCase()}`,
					no ? 4 : 5,
					"mid",
				),
			);
		}

		out.push(
			`<g class="${paint}">${S(k.slabOf(r, 0, 0.7, P, 3, 0.2), { tone: "mid", crease: "none" })}${words.join("")}${hazard(r.x, r.x + r.w, far ? r.y + r.d - 2 : r.y)}</g>`,
		);
	}

	// The back wall, a skirting line, a row of bolts along the top and the factory's sign.
	out.push(box(FLOOR.x, FLOOR.y, FLOOR.w, 4, 0, WALL_H, "mid", 0.6));
	out.push(L(k.lineOnTop([FLOOR.x + 4, BACK], [FLOOR.x + FLOOR.w, BACK], 4, P), { tone: "lo" }));
	out.push(
		D(
			Array.from({ length: 9 }, (_, i) => at(FLOOR.x + 22 + i * 44, BACK, WALL_H - 5)),
			{ size: 0.5 },
		),
	);
	const plaque = { x: 66, y: BACK, w: 100, d: 1.4, r: 0.4 };
	out.push(S(k.slabOf(plaque, 42, 11, P, 3, 0.3), { tone: "mid" }));
	out.push(text(plaque.x + plaque.w / 2, BACK + 1.4, 45.6, "SOFTWARE FACTORY", 4.8, "mid"));

	return out.join("");
}

/** The line's rooms behind the belt: their side fences, stack lights and signs. */
function farRooms() {
	const out = [];

	for (const x of [0, 82, 164, 190, 272, 354, 380, 460]) {
		out.push(fence([x, FAR.y], [x, FAR.y + FAR.d], 20));
	}

	for (const r of ROOMS.filter((r) => r.y === FAR.y)) {
		out.push(stackLight(r.id, r.x + r.w - 5, r.y + 6, 26));
	}

	return out.join("");
}

/** The line's signs, hung above the belt at the front of each room, left of where the crate stops. */
function farSigns() {
	return (
		ROOMS.filter((r) => r.y === FAR.y)
			// as: every room in the far row is a Station's.
			.map((r) => sign(r.id as StopId, r.x + 14, FAR.y + FAR.d - 1, 14, true))
			.join("")
	);
}

/** The rooms beside the line: low fences, so the line behind stays in view, and Retest's and Report's signs. */
function nearRooms() {
	const out = [];
	const back = NEAR.y;
	const front = NEAR.y + NEAR.d;
	// The back fence stops for the belts that come in: the line's down-run and Retest's chute.
	// The back fence stops where Retest's belt leaves for CI, and where the line comes down into main.
	out.push(fence([0, back], [CROSS.x - 1, back], 8));
	out.push(fence([CROSS.x + CROSS.w + 1, back], [DOWN.x - 1, back], 8));

	for (const x of [0, 130, 270, 460]) {
		out.push(fence([x, back], [x, front], 8));
	}

	// Between Retest and main, a gap for Retest's belt.
	out.push(fence([354, back], [354, RETURN.y - 1], 8));
	out.push(fence([354, RETURN.y + RETURN.d + 1], [354, front], 8));

	for (const r of [roomOf("report"), roomOf("retest")]) {
		out.push(stackLight(r.id, r.x + r.w - 5, r.y + 5, 18));
	}

	return out.join("");
}

function nearFront() {
	return (
		fence([0, NEAR.y + NEAR.d], [460, NEAR.y + NEAR.d], 5) +
		sign("retest", roomOf("retest").x + 16, NEAR.y + NEAR.d - 8, 0.8, false) +
		sign("report", roomOf("report").x + 100, NEAR.y + NEAR.d - 8, 0.8, false)
	);
}

/** Learn: the lessons from both Gates, flowing back under the floor to Triage and Draft. */
export const LEARN = {
	toDraft: k.onTop(
		[
			[GATE_X.merge, -58],
			[GATE_X.merge, -48],
			[230, -48],
			[230, -52],
		],
		0.8,
		P,
	),
	toTriage: k.onTop(
		[
			[GATE_X.confirm, -58],
			[GATE_X.confirm, -48],
			[124, -48],
			[124, -50],
		],
		0.8,
		P,
	),
};

function report() {
	// The gauge board, now standing on legs in Report's room: four windows, each labelled.
	const x0 = 56;
	const out = [box(x0, OLD_BACK, 104, 2, 16, 34, "mid", 0.5)];
	out.push(
		L(k.lineOnTop([x0 + 2, OLD_BACK + 2], [x0 + 102, OLD_BACK + 2], 46, P), { tone: "faint" }),
	);
	["SOURCES", "DRAFTS", "RETESTS", "LEAD TIME"].forEach((label, i) => {
		const x = x0 + 6 + i * 25;
		out.push(
			S(k.slabOf({ x, y: OLD_BACK + 2, w: 18, d: 1, r: 0.6 }, 26, 13, P, 3, 0.3), { tone: "hi" }),
		);
		out.push(
			S(k.slabOf({ x: x + 2, y: OLD_BACK + 3, w: 14, d: 0.4, r: 0.4 }, 28, 9, P, 3), {
				tone: "lo",
				crease: "none",
			}),
		);
		out.push(text(x + 9, OLD_BACK + 2, 22.4, label, 2.2, "lo"));
		out.push(D([at(x + 1.2, OLD_BACK + 3, 37.8), at(x + 16.8, OLD_BACK + 3, 37.8)], { size: 0.3 }));
	});
	const [x, y] = [116 + SHIFT.report, 40];

	return (
		box(x, y, 2, 2, 0, 3) +
		box(x + 70, y, 2, 2, 0, 3) +
		placed([x0, OLD_BACK, 16], [x, y, 2], 0.7, out.join(""))
	);
}

// The official feeds Intake reads (packages/source-intake/src/feeds.ts), one pipe each.
const FEEDS = ["NEXT.JS", "TURBO", "REACT", "VERCEL", "CLAUDE"];

function intake() {
	// Each feed comes in through the back wall under its name plate, into a header that pours down a chute
	// into the hopper over the belt's start.
	const pipes: string[] = [];

	FEEDS.forEach((name, i) => {
		const x = 6 + i * 10;
		pipes.push(
			S(k.slabOf({ x: x - 2.5, y: BACK, w: 9, d: 0.8, r: 0.3 }, 47, 4, P, 2, 0.2), { tone: "hi" }),
			text(x + 2, BACK + 0.8, 48.3, name, Math.min(1.8, 8 / (name.length * 0.65)), "mid"),
			box(x - 1, BACK, 6, 2, 39, 6, "mid"), // wall collar
			box(x, BACK, 4, -66 - BACK, 40, 4, "hi"),
		);
	});
	pipes.push(box(4, -66, 52, 8, 37, 9, "mid", 0.6), box(26, -58, 12, 16, 39, 4, "hi"));
	pipes.push(moved(INTAKE_BY, box(-151, -76, 3, 3, 0, 30) + box(-126, -76, 3, 3, 0, 30)));

	return calendar() + blanks() + tint("gh", printer() + pipes.join(""));
}

/** Intake's schedule on the back wall: a page of days, and the hour it runs. */
function calendar() {
	const [x, z] = [43, 20];
	const dots = [];

	for (let r = 0; r < 3; r++) {
		for (let c = 0; c < 6; c++) {
			dots.push(at(x + 2.5 + c * 1.8, BACK + 0.6, z + 2.5 + r * 2.4));
		}
	}

	return [
		S(k.slabOf({ x, y: BACK, w: 14, d: 0.6, r: 0.3 }, z, 17, P, 2, 0.2), { tone: "hi" }),
		S(k.slabOf({ x, y: BACK + 0.6, w: 14, d: 0.3, r: 0.2 }, z + 13, 4, P, 2), {
			tone: "mid",
			crease: "none",
		}),
		D([at(x + 4, BACK + 0.9, z + 17.4), at(x + 10, BACK + 0.9, z + 17.4)], { size: 0.5 }),
		text(x + 7, BACK + 0.9, z + 14.2, "DAILY", 2, "hi"),
		text(x + 7, BACK + 0.6, z + 9.2, "06:00", 2.4, "mid"),
		D(dots, { size: 0.3 }),
	].join("");
}

/** The issue printer: GitHub Issues prints one slip per new Source; the last one is still in its mouth. */
function printer() {
	const [x, y] = [49, -60];
	const out = [
		box(x, y, 12, 10, 0, 12, "mid", 0.6),
		L(k.lineOnTop([x + 3, y + 4.8], [x + 9, y + 4.8], 12, P), { tone: "lo" }),
		S(k.slabOf({ x: x + 3, y: y + 4.6, w: 6, d: 0.4, r: 0.2 }, 12, 5, P, 2), {
			tone: "hi",
			crease: "none",
		}),
		text(x + 6, y + 10, 6.4, "ISSUES", 2, "lo"),
		box(x + 1, y + 10, 10, 5, 0, 1.2, "lo"),
	];

	for (const z of [1.2, 1.7, 2.2]) {
		out.push(
			S(k.slabOf({ x: x + 3, y: y + 10.6, w: 6, d: 3.6, r: 0.2 }, z, 0.4, P, 2), {
				tone: "hi",
				crease: "none",
			}),
		);
	}

	return out.join("");
}

/** A pallet of empty crates by the hopper, one filled for each new Source. */
function blanks() {
	const [x, y] = [50, BACK + 12];
	const out = [box(x, y, 12, 12, 0, 1.5, "lo")];

	for (const z of [1.5, 10.5]) {
		out.push(box(x + 1, y + 1, CRATE, CRATE, z, 9, "hi", 0.5));
		out.push(
			L(k.sideSeam({ x: x + 1, y: y + 1, w: CRATE, d: CRATE, r: 0.6 }, z + 4.5, P, 3), {
				tone: "faint",
			}),
		);
	}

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

	return moved(INTAKE_BY, out.join(""));
}

const stampOf = (x: number, tone: k.Tone) =>
	S(k.cylinder(x, -83.5, 1, 21.6, 4, P, 10), { tone, crease: "none" }) +
	S(k.cylinder(x, -83.5, 1.8, 25.6, 2, P, 14, 0.5), { tone: "hi" });

/** Triage's "ready for an agent" stamp: the scene presses it on the crate's slip. */
export const TRIAGE_STAMP = moved(TRIAGE_BY, stampOf(-103 + SHIFT.triage, "hi"));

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

	return moved(TRIAGE_BY, out.join(""));
}

/** A plate on the back wall from x, w wide, bottom at z, h tall. */
const wallPlate = (x: number, w: number, z: number, h: number) =>
	S(k.slabOf({ x, y: BACK, w, d: 0.6, r: 0.3 }, z, h, P, 2, 0.2), { tone: "hi" });

/** Triage's room: the labels it may propose on the wall, and the cabinet of your past overrides it reads. */
function triageRoom() {
	const out = [wallPlate(103, 24, 20, 20), text(115, BACK + 0.6, 36, "LABELS", 2, "mid")];
	(
		[
			["READY FOR AGENT", "green"],
			["NEEDS INFO", "amber"],
			["WONTFIX", "red"],
		] as const
	).forEach(([label, lamp], i) => {
		const z = 31 - i * 4;
		out.push(
			`<g class="fx-${lamp}">${S(k.slabOf({ x: 105, y: BACK + 0.6, w: 2, d: 0.4, r: 0.3 }, z, 2, P, 2), { tone: "mid", crease: "none" })}</g>`,
			text(117.5, BACK + 0.6, z + 0.4, label, 1.7, "mid"),
		);
	});
	const cab = { x: 72, y: BACK + 2, w: 12, d: 10, r: 0.6 };
	out.push(S(k.slabOf(cab, 0, 26, P, 3, 0.4), { tone: "mid" }));

	for (const z of [9, 18]) {
		out.push(L(k.sideSeam(cab, z, P, 3), { tone: "faint" }));
		out.push(D([at(cab.x + 6, cab.y + cab.d, z - 2)], { size: 0.4 }));
	}

	out.push(text(cab.x + 6, cab.y + cab.d, 22, "OVERRIDES", 1.5, "mid"));

	return out.join("");
}

/** Draft's room: the brief pinned on the wall, and the deck that records the run's Trace. */
function draftRoom() {
	const out = [wallPlate(152, 26, 30, 18), text(165, BACK + 0.6, 44, "BRIEF", 2, "mid")];
	const lines = [];

	for (const [row, width] of [16, 11, 14, 8].entries()) {
		lines.push(
			k.segment([155, BACK + 0.6, 40 - row * 2.4], [155 + width, BACK + 0.6, 40 - row * 2.4], P),
		);
	}

	out.push(L(lines.join(""), { tone: "faint", free: true }));
	out.push(D([at(154, BACK + 0.6, 46.5), at(176, BACK + 0.6, 46.5)], { size: 0.45 }));
	const deck = { x: 190, y: BACK + 2, w: 20, d: 10, r: 0.8 };
	out.push(S(k.slabOf(deck, 0, 22, P, 3, 0.5), { tone: "mid" }));
	out.push(L(k.sideSeam(deck, 15, P, 3), { tone: "faint" }));
	out.push(text(deck.x + 10, deck.y + deck.d, 17.6, "TRACE", 2, "mid"));

	for (const x of [195, 205]) {
		out.push(S(k.cylinder(x, BACK + 7, 3.6, 22, 1, P, 24, 0.3), { tone: "hi" }));
		out.push(S(k.cylinder(x, BACK + 7, 1, 23, 0.6, P, 12), { tone: "lo", crease: "none" }));
	}

	return out.join("");
}

/** The confirm Gate's doorway: its name painted in your colour, and the stand with the ink pad and the notepad you write your reason on. */
function confirmDoor() {
	const x = GATE_X.confirm;
	const stand = { x: x + 1, y: BACK + 6, w: 7, d: 6, r: 0.5 };

	return tint(
		"you",
		painted(x, BACK + 22, "CONFIRM", 2.6, "mid") +
			S(k.slabOf(stand, 0, 14, P, 3, 0.4), { tone: "mid" }) +
			S(k.slabOf({ x: x + 1.8, y: BACK + 6.8, w: 3, d: 4.4, r: 0.3 }, 14, 0.6, P, 2), {
				tone: "lo",
				crease: "none",
			}) +
			S(k.slabOf({ x: x + 5.2, y: BACK + 6.6, w: 2.4, d: 4, r: 0.2 }, 14, 0.4, P, 2), {
				tone: "hi",
				crease: "none",
			}),
	);
}

/** Draft's wrist and gripper, at the end of the boom: the scene works them over the crate. */
export const DRAFT_WRIST = moved(
	DRAFT_BY,
	S(k.cylinder(22 + SHIFT.draft, -64, 2, 34, 9, P, 14), { tone: "mid", crease: "none" }) +
		box(19 + SHIFT.draft, -66, 6, 4, 31, 3, "mid"),
);

function draft() {
	// A workbench: a screen of code, and a robot arm reaching over the belt.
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

	return moved(DRAFT_BY, out.join(""));
}

/** Ship's forklift, parked facing the line: body, cage, mast and forks. */
function forklift(x: number, y: number) {
	const out = [];

	for (const [dx, dy] of [
		[1, -1],
		[8, -1],
	] as const) {
		out.push(box(x + dx, y + dy, 4, 1, 0, 4, "lo", 0.2));
	}

	out.push(box(x, y, 13, 8, 2, 7, "mid", 0.5)); // the body
	out.push(box(x, y + 1, 3, 6, 9, 3, "mid", 0.4)); // the counterweight
	out.push(box(x + 4, y + 2, 4, 4, 9, 2, "lo", 0.3)); // the seat

	for (const [dx, dy] of [
		[3.5, 0.5],
		[10, 0.5],
		[3.5, 6.5],
		[10, 6.5],
	] as const) {
		out.push(box(x + dx, y + dy, 1, 1, 9, 9, "mid", 0.1));
	}

	out.push(box(x + 3, y, 8.5, 8, 18, 1, "mid", 0.3)); // the roof
	out.push(
		box(x + 13, y + 1, 1.4, 1.4, 0, 20, "mid", 0.1),
		box(x + 13, y + 5.6, 1.4, 1.4, 0, 20, "mid", 0.1),
	);
	out.push(box(x + 13, y + 1, 1.4, 6, 18, 1.2, "mid", 0.1)); // the mast's crossbar
	out.push(
		box(x + 14.4, y + 1.4, 7, 1.2, 1, 0.6, "hi", 0.1),
		box(x + 14.4, y + 5.4, 7, 1.2, 1, 0.6, "hi", 0.1),
	);

	for (const [dx, dy] of [
		[1, 8],
		[8, 8],
	] as const) {
		out.push(box(x + dx, y + dy, 4, 1, 0, 4, "lo", 0.2));
	}

	return out.join("");
}

/** Retest's room: the hood its belt runs every changed Experiment through again, and the ranges it updates within. */
function retestRoom() {
	const hood = { x: 321, w: 12 }; // the crate waits right of it, then goes through it to CI
	const front = RETURN.y + RETURN.d + 2;
	// ponytail: the ranges are copied from apps/web/package.json and the root's; update them with a major bump.
	const ranges = ["NEXT ^16.5", "REACT ~19.2", "TURBO ^2.11"];
	const out = [
		box(hood.x + 1, RETURN.y - 4, 3, 2, 0, 20, "mid"),
		box(hood.x + hood.w - 4, RETURN.y - 4, 3, 2, 0, 20, "mid"),
		box(hood.x + 1, front, 3, 2, 0, 20, "mid"),
		box(hood.x + hood.w - 4, front, 3, 2, 0, 20, "mid"),
		box(hood.x, RETURN.y - 4, hood.w, front + 2 - (RETURN.y - 4), 20, 5, "mid", 0.5),
		text(hood.x + hood.w / 2, front + 2, 21.4, "RE-RUN", 2, "hi"),
		// The hood's lamps: the scene blinks them while the crate waits in the room.
		`<g class="fx-rerun">${D(
			[0, 1, 2, 3].map((i) => at(hood.x + 2.5 + i * 2.3, front + 2, 23.6)),
			{ size: 0.35 },
		)}</g>`,
	];
	// The board of ranges, standing at the back of the room.
	const board = { x: 278, y: 38 };
	out.push(box(board.x + 1, board.y, 1, 1, 0, 10), box(board.x + 20, board.y, 1, 1, 0, 10));
	out.push(
		S(k.slabOf({ x: board.x, y: board.y + 1, w: 22, d: 0.8, r: 0.3 }, 10, 16, P, 2, 0.2), {
			tone: "hi",
		}),
		text(board.x + 11, board.y + 1.8, 22.6, "VERSIONS", 2, "mid"),
	);
	ranges.forEach((range, i) =>
		out.push(text(board.x + 11, board.y + 1.8, 18.6 - i * 3.2, range, 1.7, "lo")),
	);

	return tint("gh", out.join(""));
}

/** Report's room: a bar chart of the week, and the desk where Monday's report is printed. */
function reportRoom() {
	const out = [box(140, 62, 20, 8, 0, 2, "mid", 0.3)];
	[6, 11, 16, 9].forEach((h, i) => out.push(box(142 + i * 4.4, 64, 3.2, 4, 2, h, "hi", 0.3)));
	const desk = { x: 246, y: 58, w: 18, d: 12, r: 0.6 };
	out.push(S(k.slabOf(desk, 0, 10, P, 3, 0.4), { tone: "mid" }));
	out.push(text(desk.x + desk.w / 2, desk.y + desk.d, 5.4, "MONDAY", 1.8, "lo"));

	for (const z of [10, 10.6, 11.2, 11.8]) {
		out.push(
			S(k.slabOf({ x: desk.x + 3, y: desk.y + 2, w: 8, d: 6, r: 0.2 }, z, 0.4, P, 2), {
				tone: "hi",
				crease: "none",
			}),
		);
	}

	return tint("gh", out.join(""));
}

/** The library's reading table: an open book and a lamp, where the agents read before they work. */
function readingTable() {
	const t = { x: 98, y: 52, w: 24, d: 14, r: 0.6 };
	const out = [];

	for (const [x, y] of [
		[t.x + 1, t.y + 1],
		[t.x + t.w - 3, t.y + 1],
		[t.x + 1, t.y + t.d - 3],
		[t.x + t.w - 3, t.y + t.d - 3],
	] as const) {
		out.push(box(x, y, 2, 2, 0, 9, "mid", 0.2));
	}

	out.push(S(k.slabOf(t, 9, 1.4, P, 3, 0.3), { tone: "mid" }));
	out.push(
		S(k.slabOf({ x: t.x + 4, y: t.y + 4, w: 6, d: 7, r: 0.3 }, 10.4, 0.6, P, 2), {
			tone: "hi",
			crease: "none",
		}),
		S(k.slabOf({ x: t.x + 10.4, y: t.y + 4, w: 6, d: 7, r: 0.3 }, 10.4, 0.6, P, 2), {
			tone: "hi",
			crease: "none",
		}),
		S(k.cylinder(t.x + 20, t.y + 4, 2, 10.4, 0.8, P, 14), { tone: "mid" }),
		S(k.cylinder(t.x + 20, t.y + 4, 0.4, 11.2, 7, P, 8), { tone: "mid", crease: "none" }),
		S(k.cylinder(t.x + 20, t.y + 4, 2.6, 17, 3, P, 16, 0.6), { tone: "hi" }),
	);

	return out.join("");
}

/** main's sign: the branch's name and how many Experiments are live on the site. */
function mainSign(experiments: number) {
	const [x, y] = [374, 39];

	return [
		box(x + 1, y, 1, 1, 0, 24),
		box(x + 36, y, 1, 1, 0, 24),
		S(k.slabOf({ x, y: y + 1, w: 38, d: 0.8, r: 0.3 }, 22, 9, P, 2, 0.2), { tone: "hi" }),
		text(x + 19, y + 1.8, 26.4, "MAIN", 3.4, "mid"),
		text(x + 19, y + 1.8, 23.2, `${experiments} LIVE ON THE SITE`, 1.8, "lo"),
	].join("");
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

function truck() {
	// Vercel's truck, backed up to main's dispatch belt: a cargo box open at the back, a cab, wheels and a sign.
	const cab = { x: TRUCK.x + TRUCK.w, y: TRUCK.y + 2, w: 22, d: 22, r: 2 };
	const wheels = [TRUCK.x + 8, TRUCK.x + 38, cab.x + 6];
	const out = [halo(TRUCK.x, TRUCK.y, TRUCK.w + cab.w, TRUCK.d)];

	for (const x of wheels) {
		out.push(box(x, TRUCK.y - 1, 10, 3, 0, 8, "lo", 0.4));
	}

	out.push(S(k.slabOf(TRUCK, 6, 30, P, 3, 0.6), { tone: "mid" }));
	out.push(L(k.sideSeam(TRUCK, 32, P, 3), { tone: "faint" }));
	out.push(box(TRUCK.x - 0.4, TRUCK.y + 3, 1, TRUCK.d - 6, 8, 25, "lo", 0.2)); // the open back
	out.push(S(k.slabOf(cab, 6, 22, P, 4, 0.8), { tone: "mid" }));
	out.push(box(cab.x + 4, cab.y + cab.d, 14, 0.6, 18, 7, "lo", 0.2)); // the side window
	out.push(text(TRUCK.x + TRUCK.w / 2, TRUCK.y + TRUCK.d, 22, "TO THE SITE", 4, "mid"));
	out.push(text(TRUCK.x + TRUCK.w / 2, TRUCK.y + TRUCK.d, 16, "ON EVERY MERGE", 2.4, "lo"));

	for (const x of wheels) {
		out.push(box(x, TRUCK.y + TRUCK.d - 2, 10, 3, 0, 8, "lo", 0.4));
	}

	return out.join("");
}

function gatePost(x: number, y: number) {
	return [
		S(k.cylinder(x, y, 3, 0, 2, P, 20, 0.4), { tone: "mid" }),
		S(k.cylinder(x, y, 1.6, 2, 20, P, 14), { tone: "mid", crease: "none" }),
		S(k.slabOf({ x: x - 3, y: y - 3, w: 6, d: 6, r: 0.8 }, 22, 4, P, 3, 0.4), { tone: "hi" }),
	].join("");
}

const arms = (x: number) => ({
	closed:
		box(x - 1, LINE.y - 5, 2, LINE.d + 12, 23, 2, "hi") +
		D([at(x, LINE.y + LINE.d + 6, 25)], { size: 0.4 }),
	open: box(x - 1, LINE.y - 7, 2, 2, 26, 22, "hi"),
});

/** The barrier arms, closed (across the belt) and open (straight up), for both Gates. */
export const ARMS = { confirm: arms(GATE_X.confirm), merge: arms(GATE_X.merge) };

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

	// A little smaller than life, so the doorway keeps room around them; scaled about their feet.
	return placed([x, y, 0], [x, y, 0], 0.8, out.join(""));
}

/** CI's room: Turborepo's cache rack and the browser check's screen on the wall. */
function ciRoom() {
	const rack = { x: 220, y: BACK + 2, w: 12, d: 10, r: 0.6 };
	const out = [S(k.slabOf(rack, 0, 34, P, 3, 0.4), { tone: "mid" })];
	const leds = [];

	for (let z = 6; z < 30; z += 5) {
		out.push(L(k.sideSeam(rack, z, P, 3), { tone: "faint" }));
		leds.push(
			at(rack.x + 2.5, rack.y + rack.d, z + 2.5),
			at(rack.x + 4.5, rack.y + rack.d, z + 2.5),
		);
	}

	out.push(
		D(leds, { size: 0.35 }),
		text(rack.x + 6, rack.y + rack.d, 30.6, "TURBO CACHE", 1.3, "mid"),
	);
	// The browser: a window with its three dots and a page of blocks.
	out.push(wallPlate(250, 21, 26, 16));
	out.push(L(k.segment([250, BACK + 0.6, 38.5], [271, BACK + 0.6, 38.5], P), { tone: "mid" }));
	out.push(
		D(
			[0, 1, 2].map((i) => at(252 + i * 1.6, BACK + 0.6, 40.3)),
			{ size: 0.35 },
		),
	);
	out.push(
		S(k.slabOf({ x: 252.5, y: BACK + 0.6, w: 16, d: 0.3, r: 0.2 }, 28, 7, P, 2), {
			tone: "lo",
			crease: "none",
		}),
		text(260.5, BACK + 0.6, 36, "BROWSER CHECK", 1.4, "mid"),
	);

	return out.join("");
}

/** The merge Gate's doorway: its name painted in your colour, and the screen where you try the preview. */
function mergeDoor() {
	const x = GATE_X.merge;

	return (
		tint("you", painted(x, BACK + 22, "MERGE", 2.6, "mid")) +
		tint(
			"vercel",
			box(x + 3, BACK + 8, 3, 3, 0, 14, "mid") +
				S(k.slabOf({ x: x - 1, y: BACK + 11, w: 11, d: 0.8, r: 0.3 }, 13, 8, P, 2, 0.2), {
					tone: "mid",
				}) +
				S(k.slabOf({ x: x - 0.2, y: BACK + 11.8, w: 9.4, d: 0.3, r: 0.2 }, 14, 6, P, 2), {
					tone: "hi",
					crease: "none",
				}),
		) +
		text(x + 4.5, BACK + 12.1, 16.4, "PREVIEW", 1.7, "mid")
	);
}

/** Ship's room: the board of deploys with its LIVE lamp, and Redis's tank of each visitor's daily quota. */
function shipRoom() {
	const out = [wallPlate(304, 24, 20, 18), text(316, BACK + 0.6, 34, "DEPLOYS", 2, "mid")];
	const lines = [];

	for (const [row, width] of [14, 10, 12].entries()) {
		lines.push(
			k.segment([310, BACK + 0.6, 29 - row * 2.6], [310 + width, BACK + 0.6, 29 - row * 2.6], P),
		);
	}

	out.push(L(lines.join(""), { tone: "faint", free: true }));
	out.push(
		`<g class="fx-green">${S(k.slabOf({ x: 306, y: BACK + 0.6, w: 2, d: 0.4, r: 0.3 }, 27.6, 2, P, 2), { tone: "mid", crease: "none" })}</g>`,
		text(316, BACK + 0.6, 21.4, "LIVE ON THE SITE", 1.4, "lo"),
	);
	out.push(tint("vercel", forklift(330, BACK + 28)));
	const [tx, ty] = [357, BACK + 13];
	out.push(
		S(k.cylinder(tx, ty, 6, 0, 2, P, 28, 0.4), { tone: "mid" }),
		S(k.cylinder(tx, ty, 5.4, 2, 22, P, 28, 1.2), { tone: "hi" }),
		L(k.sideArc(tx, ty, 5.4, 10, P, 20) + k.sideArc(tx, ty, 5.4, 18, P, 20), { tone: "faint" }),
		text(tx, ty + 5.4, 13.4, "QUOTA", 1.8, "mid"),
	);

	return out.join("");
}

function ci() {
	// The test cabinet behind the belt, its lamp row facing the viewer, and the hood over the belt.
	const cab = { x: 236, y: -78, w: 28, d: 26, r: 1 };
	const out = [halo(cab.x, cab.y, cab.w, cab.d)];
	out.push(S(k.slabOf(cab, 0, 34, P, 3, 0.6), { tone: "mid" }));
	out.push(L(k.sideSeam(cab, 30, P, 3), { tone: "faint" }));
	const vents = [];
	const face = cab.y + cab.d;

	for (let z = 6; z < 14; z += 2) {
		vents.push(k.segment([cab.x + 5, face, z], [cab.x + cab.w - 5, face, z], P));
	}

	out.push(L(vents.join(""), { tone: "lo" }));
	out.push(box(248, LINE.y - 6, 4, 4, 0, 30, "mid")); // the hood's back post

	return out.join("");
}

function ciFront() {
	const out = [box(248, LINE.y + LINE.d + 2, 4, 4, 0, 30, "mid")]; // the front post
	out.push(box(247, LINE.y - 6, 6, LINE.d + 12, 30, 4, "mid"));
	out.push(
		S(k.slabOf({ x: 248, y: LINE_Y - 4, w: 4, d: 8, r: 0.5 }, 27, 3, P, 2, 0.3), { tone: "hi" }),
	);

	return out.join("");
}

/** The CI lamps on the cabinet's front, one per check: lint, types, tests, the browser. */
export const LAMPS = [241, 246.5, 252, 257.5].map((x) => at(x + SHIFT.ci, -52, 29.5));

function ship() {
	return box(330, LINE.y - 6, 4, 4, 0, 30, "mid"); // the door's back post
}

function shipFront() {
	// The loading door over the end of the line, rolled up, and its front post.
	const out = [box(330, LINE.y + LINE.d + 2, 4, 4, 0, 30, "mid")];
	out.push(box(328, LINE.y - 7, 8, LINE.d + 14, 30, 6, "mid", 0.5));
	const roll = { x: 329.5, y: LINE.y - 5, w: 5, d: LINE.d + 10, r: 2.4 };
	out.push(S(k.slabOf(roll, 36, 5, P, 6, 0.4), { tone: "hi" }));

	return out.join("");
}

/** The beacon on Ship's lintel, off and on. */
const lamp = (x: number, y: number, z: number) => (on: boolean) =>
	S(k.cylinder(x, y, 1.6, z, 0.8, P, 16, 0.2), { tone: "mid" }) +
	S(k.cylinder(x, y, 1.2, z + 0.8, 2, P, 16, 0.5), { tone: on ? "hi" : "lo", lit: on });
const beacon = lamp(332 + SHIFT.ship, LINE.y + LINE.d + 4, 41);
export const LAMP = {
	ship: { off: beacon(false), on: beacon(true) },
};

const TOP = [375, 389, 403, 417];
/** How many crates the shelf holds: four on each deck. */
export const SHELF_SLOTS = TOP.length * 2;
/** The shelf's middle line, where crates sit in main. */
export { SHELF_Y };

function shelf(count: number) {
	// The shelf of live Experiments in main: two decks on posts, one crate per Experiment on the site.
	const out = [halo(SHELF.x, SHELF.y, SHELF.w, SHELF.d)];
	const posts = [SHELF.x, SHELF.x + SHELF.w - 2];
	out.push(S(k.slabOf(SHELF, 0, 1.5, P, 3, 0.3), { tone: "mid" }));

	for (const x of posts) {
		out.push(box(x, SHELF.y, 2, 2, 0, BELT_Z - 1.5, "mid"));
	}

	// The top deck fills first, so the live ones are in view; the rest go below.
	out.push(
		...TOP.slice(0, Math.max(0, count - TOP.length)).map((x) => crateOnShelf([x, SHELF_Y, 1.5])),
	);

	for (const x of posts) {
		out.push(box(x, SHELF.y + SHELF.d - 2, 2, 2, 0, BELT_Z - 1.5, "mid"));
	}

	out.push(S(k.slabOf(SHELF, BELT_Z - 1.5, 1.5, P, 3, 0.3), { tone: "mid" }));

	return out.join("");
}

/** The crates on the shelf's top deck, left to right: the scene draws them, so Retest can take the last. */
// The top deck fills from the right, so the newest crate sits at the left end, where Retest's belt starts.
const topCrates = (count: number) =>
	TOP.slice(TOP.length - Math.min(count, TOP.length)).map((x) => ({
		x,
		svg: crateOnShelf([x, SHELF_Y, BELT_Z]),
	}));

/** The next free slot on the top deck, where a merged crate lands. */
// ponytail: with the top deck full it lands just past the shelf's left end, on Retest's belt.
export const nextSlot = (count: number) => TOP[TOP.length - 1 - count] ?? (TOP[0] ?? 0) - 14;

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
	const [x, y, z] = CRATE_AT.intake;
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
	// The skills: a low shelf of binders in the library, one per skill in .claude/skills.
	const out = [box(-62, OLD_BACK, 2, 6, 23, 5, "mid"), box(-20, OLD_BACK, 2, 6, 23, 5, "mid")];
	out.push(box(-66, OLD_BACK, 52, 8, 28, 1.6, "mid", 0.3));
	out.push(text(-36, OLD_BACK, 43, "SKILLS", 3.4, "mid"));

	for (let i = 0; i < count; i++) {
		const x = -63 + i * 6.6;
		const h = 10 + (i % 3);
		out.push(box(x, OLD_BACK + 1, 5.4, 6, 29.6, h, i % 2 ? "mid" : "hi", 0.3));
		out.push(
			L(k.segment([x + 2.7, OLD_BACK + 7, 31.6], [x + 2.7, OLD_BACK + 7, 29.6 + h - 3], P), {
				tone: "faint",
			}),
		);
		out.push(D([at(x + 2.7, OLD_BACK + 7, 29.6 + h - 1.6)], { size: 0.4 }));
	}

	// A low cabinet under them, in place of the wall they hung on.
	return box(2, 38, 56, 9, 0, 3, "mid") + moved([70, 146, -20], out.join(""));
}

function poster(lines: number) {
	// The rules: a board on legs in the library, one printed line per section of the code standards.
	const out = [box(14, OLD_BACK, 36, 1, 40, 22, "hi", 0.2)];
	out.push(text(32, OLD_BACK + 1, 57.6, "RULES", 3.4, "mid"));
	const rows = [];

	for (let i = 0; i < lines; i++) {
		const z = 54 - i * 1.9;
		rows.push(k.segment([18.5, OLD_BACK + 1, z], [18.5 + 14 + ((i * 7) % 11), OLD_BACK + 1, z], P));
	}

	out.push(L(rows.join(""), { tone: "lo", free: true }));
	out.push(
		D(
			Array.from({ length: lines }, (_, i) => at(16.6, OLD_BACK + 1, 54 - i * 1.9)),
			{ size: 0.3 },
		),
	);
	out.push(D([at(15.4, OLD_BACK + 1, 60.8), at(48.6, OLD_BACK + 1, 60.8)], { size: 0.4 }));

	return box(59, 38, 2, 1, 0, 2) + box(91, 38, 2, 1, 0, 2) + moved([44, 146, -38], out.join(""));
}

function cabinet() {
	// The context: a filing cabinet at the library's front, CONTEXT.md lying on top.
	const plan = { x: 2, y: 60, w: 16, d: 16, r: 0.8 };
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
		k.faceTextSvg(k.sideMatrix([front + 0.2, plan.y + 8], 27.2, P, "right"), "CONTEXT", {
			size: 1.8,
			tone: "lo",
			anchor: "middle",
		}),
		k.faceTextSvg(k.sideMatrix([front + 0.2, plan.y + 8], 17.2, P, "right"), "DECISIONS", {
			size: 1.8,
			tone: "lo",
			anchor: "middle",
		}),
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
	under: floor(),
	back:
		clockBack() +
		shift(SHIFT.triage, triageRoom()) +
		shift(SHIFT.draft, draftRoom()) +
		shift(SHIFT.ci, ciRoom()) +
		shift(SHIFT.ship, shipRoom()) +
		farRooms() +
		confirmDoor() +
		mergeDoor() +
		shift(SHIFT.intake, intake()) +
		tint("claude", shift(SHIFT.triage, triage()) + shift(SHIFT.draft, draft())) +
		tint("gh", shift(SHIFT.ci, ci()) + shift(SHIFT.ship, ship())) +
		gatePost(GATE_X.confirm, LINE.y - 3) +
		gatePost(GATE_X.merge, LINE.y - 3) +
		farSigns() +
		conveyor([
			[LINE, "x"],
			[DOWN, "y"],
		]) +
		tint(
			"gh",
			conveyor([
				[CROSS, "y"],
				[RETURN, "x"],
			]),
		) +
		nearRooms() +
		retestRoom() +
		tint("gh", report()) +
		reportRoom() +
		tint("lib", binders(skills) + poster(rules) + cabinet() + readingTable()) +
		mainSign(experiments) +
		conveyor([[DISPATCH, "x"]]) +
		shelf(experiments) +
		tint("vercel", truck()),
	crate: { source: crate("source"), draft: crate("draft") },
	front:
		tint("gh", shift(SHIFT.intake, intakeFront()) + shift(SHIFT.ci, ciFront())) +
		tint("vercel", shift(SHIFT.ship, shipFront())) +
		nearFront(),
	you: {
		confirm: tint("you", you(GATE_X.confirm, -60)),
		merge: tint("you", you(GATE_X.merge, -60)),
	},
	top: topCrates(experiments),
});

// The live floor: what GitHub says waits now, drawn over the static scene by live.tsx.

/** Where an HTML element sits over the scene, as a share of the figure. */
export const pin = ([x, y, z]: k.Point3) => {
	const [px, py] = at(x, y, z);

	return { left: `${(px / W) * 100}%`, top: `${(py / H) * 100}%` };
};

export type QueueId = "intake" | "triage" | "draft";

// Intake's queue rides its belt past where it drops the tour's crate; Triage's and Draft's wait on the aisle, at their door.
const QUEUE_AT: Record<QueueId, k.Point3> = {
	intake: [52, LINE_Y, BELT_Z],
	triage: [100, LINE.y + LINE.d + 10, 0],
	draft: [206, LINE.y + LINE.d + 10, 0],
};

/** Where crate `i` of a queue sits, counting from the left: one crate and a gap apart. */
export const queueAt = (id: QueueId, i: number): k.Point3 => {
	const [x, y, z] = QUEUE_AT[id];

	return [x + i * (CRATE + 1), y, z];
};

/** A queue's waiting crates, all Sources, drawn left to right so the nearer one covers the farther. */
export const waiting = (id: QueueId, crates: number) =>
	`<g class="fx-source">${Array.from({ length: crates }, (_, i) => crateOnShelf(queueAt(id, i))).join("")}</g>`;

/** A small table beside you at a Gate, with a sheet of paper on it for each thing waiting. */
export function papers(gate: "confirm" | "merge", sheets: number) {
	const x = GATE_X[gate] + 7;
	const y = -62.5;
	const out = [box(x, y, 5, 5, 0, 12, "mid", 0.3)];

	for (let i = 0; i < sheets; i++) {
		const plan = { x: x + 0.5 + (i % 2) * 0.3, y: y + 0.5, w: 4, d: 4, r: 0.2 };
		out.push(S(k.slabOf(plan, 12 + i * 0.8, 0.6, P, 2), { tone: "hi", crease: "none" }));
	}

	return tint("you", out.join(""));
}

/** The status lamps on top of CI's and Retest's signs, and Retest's wall clock beside its sign. */
export const STATUS_AT = {
	ci: at(roomOf("ci").x + 14, FAR.y + FAR.d - 0.2, 24.5),
	retest: at(roomOf("retest").x + 16, NEAR.y + NEAR.d - 7.2, 11),
};
export const RETEST_CLOCK_AT = at(roomOf("retest").x + 32, NEAR.y + NEAR.d - 7.2, 5);
