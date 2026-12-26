"use client";

import type { VisualizationProps } from "@workspace/trace";
import type { CSSProperties, ReactNode } from "react";
import { SceneWithPanel } from "@workspace/design-system/components/behind-the-scene";
import { Key, Say } from "@workspace/design-system/components/scene-text";
import * as k from "@workspace/iso-kit";
import { STAGES, type Stage } from "./events";
import experiment from "./experiment";
import { type PartState, type Room, stepAt, story, TRIPS } from "./story";

// World units: x along the back wall, y toward the viewer, z up. Built once at module load.
const W = 600;
const H = 400;
const ROOM = 108; // one room's width
const FLOOR = { x: -166, y: -74, w: ROOM * 3 + 8, d: 134, r: 2 };
const SLAB = 8; // the floor's thickness
const BACK = FLOOR.y + 4; // the front face of the back wall
const WALL = 116;
const FRONT = 14; // where the rooms end and the corridor starts
const LEFT = FLOOR.x + 4; // the first room's left edge

// Inside a room, x counts from its left edge.
const DOOR = { x: 6, w: 32, h: 50 };
const BED = { x: 46, y: BACK + 3, w: 38, d: 44, top: 11 };
const TABLE = { x: 64, y: -18, w: 38, d: 22, top: 15 };
const GUEST_IN = { x: 45, y: -2 };
const GUEST_OUT = { x: 22, y: 38 };
const CORRIDOR = { x: ROOM + 78, y: 42 }; // where the guest waits when no room is the subject

const P = k.fitProjection(
	[...k.boxCorners(FLOOR, -SLAB, 0), [FLOOR.x, BACK, WALL], [FLOOR.x + FLOOR.w, BACK, WALL]],
	W,
	H,
	{ pad: 6, azimuth: 72 },
);

/** The drawn part of the canvas: the frame crops to it, so the scene fills the figure. */
const VIEW = (() => {
	const [left] = k.iso([FLOOR.x, FLOOR.y + FLOOR.d, 0], P);
	const [right] = k.iso([FLOOR.x + FLOOR.w, FLOOR.y, 0], P);
	const [, top] = k.iso([FLOOR.x, BACK, WALL], P);
	const [, bottom] = k.iso([FLOOR.x + FLOOR.w, FLOOR.y + FLOOR.d, -SLAB], P);
	const pad = 6;

	return {
		x: Math.floor(left - pad),
		y: Math.floor(top - pad),
		w: Math.ceil(right - left + 2 * pad),
		h: Math.ceil(bottom - top + 3 * pad),
	};
})();

const S = k.solidSvg;
const L = k.lineSvg;
const D = k.dotsSvg;
const at = (x: number, y: number, z: number) => k.iso([x, y, z], P);
const front = (x: number, y: number, z: number) => k.sideMatrix([x, y], z, P, "left");
const plan = (x: number, y: number, w: number, d: number, r = 0.6): k.Plan => ({ x, y, w, d, r });
const box = (
	x: number,
	y: number,
	w: number,
	d: number,
	z: number,
	h: number,
	tone: k.Tone = "mid",
	bevel = 0.4,
) => S(k.slabOf(plan(x, y, w, d), z, h, P, 3, bevel), { tone });
const post = (x: number, y: number, r: number, z: number, h: number, tone: k.Tone = "mid") =>
	S(k.cylinder(x, y, r, z, h, P, 24, 0.3), { tone });

/** A solid washed in the colour of the kind of content it stands for. */
function tinted(paths: k.SolidPaths, part: Stage) {
	return `${S(paths, { tone: "mid" })}<path class="wash" data-part="${part}" d="${paths.fill}"/>`;
}

/** An open or closed line on a plane facing the viewer, from its x and z corners. */
const upright = (y: number, corners: [number, number][], closed = false) =>
	k.pathOf(
		k.pointsAt(
			corners.map(([x, z]): k.Point3 => [x, y, z]),
			P,
		),
		closed,
	);
const frameOf = (x: number, z: number, w: number, h: number): [number, number][] => [
	[x, z],
	[x + w, z],
	[x + w, z + h],
	[x, z + h],
];

function building() {
	const out = [`<path class="iso-halo" d="${k.haloOf(FLOOR, -SLAB, SLAB, P)}"/>`];
	out.push(S(k.slabOf(FLOOR, -SLAB, SLAB, P, 4, 1), { tone: "mid" }));
	const boards = [];

	for (let y = BACK + 12; y < FRONT; y += 12) {
		boards.push(k.lineOnTop([FLOOR.x, y], [FLOOR.x + FLOOR.w, y], 0, P));
	}

	out.push(L(boards.join(""), { tone: "faint" }));
	// The corridor's runner carpet, with a border.
	const runner = plan(FLOOR.x + 6, FRONT + 8, FLOOR.w - 12, FLOOR.y + FLOOR.d - FRONT - 14, 1);
	out.push(L(k.planOutline(runner, 0, P), { tone: "lo" }));
	out.push(L(k.planOutline(k.insetPlan(runner, 2.5), 0, P), { tone: "faint" }));

	out.push(box(FLOOR.x, FLOOR.y, FLOOR.w, 4, 0, WALL, "lo", 0.6));
	out.push(box(FLOOR.x, BACK, FLOOR.w, 1.2, 0, 5, "lo", 0.3));
	out.push(box(FLOOR.x, BACK, FLOOR.w, 1.2, 94, 1.6, "lo", 0.3));
	out.push(
		k.faceTextSvg(
			front(FLOOR.x + FLOOR.w / 2, BACK + 0.4, 102),
			(experiment.formerTitle ?? experiment.topic).toUpperCase(),
			{
				size: 8.5,
				tone: "mid",
				anchor: "middle",
			},
		),
	);

	return out.join("");
}

/** A low wall between two rooms, cut away so the rooms stay in view. */
const divider = (x: number) => box(x - 1.2, BACK, 2.4, FRONT - BACK, 0, 12, "lo", 0.3);

/** What is there before anything loads: the window, and marks on the floor where things will stand. */
function emptyRoom(x: number) {
	const y = BACK + 0.2;
	const [wx, wz, ww, wh] = [x + 8, 40, 30, 40];
	const out = [box(wx - 2, BACK, ww + 4, 2, wz - 3, 2.4, "mid", 0.2)];
	out.push(L(upright(y, frameOf(wx, wz, ww, wh), true), { tone: "mid" }));
	out.push(L(upright(y, frameOf(wx + 2, wz + 2, ww - 4, wh - 4), true), { tone: "lo" }));
	out.push(
		L(
			k.segment([wx + ww / 2, y, wz + 2], [wx + ww / 2, y, wz + wh - 2], P) +
				k.segment([wx + 2, y, wz + 24], [wx + ww - 2, y, wz + 24], P),
			{ tone: "lo" },
		),
	);
	const marks = [
		plan(x + BED.x, BED.y, BED.w, BED.d, 1),
		plan(x + TABLE.x, TABLE.y, TABLE.w, TABLE.d, 1),
	];
	out.push(L(marks.map((m) => k.planOutline(m, 0, P)).join(""), { tone: "lo", dashed: true }));

	return out.join("");
}

function bed(x: number) {
	const { y, w, d, top } = BED;
	const bx = x + BED.x;
	const out = [box(bx - 1, y - 2, w + 2, 2.4, 0, 27, "mid", 0.6)];
	out.push(box(bx, y, w, d, 2, 5, "mid", 0.4));
	out.push(S(k.slabOf(plan(bx + 0.6, y + 0.4, w - 1.2, d - 1, 2), 7, top - 7, P, 4, 0.6)));
	const blanket = plan(bx - 0.4, y + 19, w + 0.8, d - 18.6, 1.6);
	out.push(tinted(k.slabOf(blanket, 5, top - 4.4, P, 4, 0.6), "shell"));
	out.push(
		L(k.lineOnTop([bx - 0.4, y + 24], [bx + w + 0.4, y + 24], top + 0.6, P), { tone: "lo" }),
	);

	return out.join("");
}

function table(x: number) {
	const { y, w, d, top } = TABLE;
	const tx = x + TABLE.x;
	const out = k
		.corners(plan(tx, y, w, d, 0), 2.4)
		.map(([lx, ly]) => box(lx - 1, ly - 1, 2, 2, 0, top - 2, "lo", 0.2));
	out.push(tinted(k.slabOf(plan(tx, y, w, d, 1.2), top - 2, 2, P, 4, 0.4), "shell"));

	return out.join("");
}

/** The heading of the Demo's page, in a frame on the wall. */
function picture(x: number) {
	const y = BACK + 1.4;

	return [
		box(x + 48, BACK, 52, 1.4, 69, 17, "mid", 0.3),
		L(upright(y, frameOf(x + 49.6, 70.6, 48.8, 13.8), true), { tone: "lo" }),
		`<text class="tint" data-part="shell" transform="${front(x + 74, y, 75)}" font-size="7.8" text-anchor="middle">Your trip</text>`,
	].join("");
}

/** A standing card facing the viewer: the lines are centred on it. */
function card(x: number, y: number, z: number, w: number, lines: string[], part?: Stage) {
	const h = lines.length * 7 + 4;
	const attributes = part ? `class="tint" data-part="${part}"` : 'class="sign"';
	const text = lines.map((line, i) => {
		const baseline = z + h - 7 - i * 7;

		return `<text ${attributes} transform="${front(x + w / 2, y + 1.2, baseline)}" font-size="5.2" text-anchor="middle">${line}</text>`;
	});

	return box(x, y, w, 1.2, z, h, "mid", 0.2) + text.join("");
}

const bedCard = (x: number, lines: string[], part?: Stage) =>
	card(x + BED.x + 1, BED.y + 5, BED.top + 5, 36, lines, part);
const tableCard = (x: number, lines: string[], part?: Stage) =>
	card(x + TABLE.x + 2, TABLE.y + 3, TABLE.top, 34, lines, part);

/** The part below `prefetch()`: a welcome card and two pillows on the bed. */
function welcome(x: number, trip: string) {
	const pillows = [2, 20].map((dx) =>
		tinted(k.slabOf(plan(x + BED.x + dx, BED.y + 8, 16, 9, 3), BED.top, 4, P, 6, 1), "prefetch"),
	);

	return bedCard(x, ["Route map", `of ${trip.toLowerCase()}`], "prefetch") + pillows.join("");
}

/** The part below `navigation()`: a menu card, a covered dish, a plate and a glass on the table. */
function dinner(x: number) {
	const { y, top } = TABLE;
	const tx = x + TABLE.x;
	const dish = [
		k.cylinder(tx + 12, y + 14, 6.4, top, 1, P, 32, 0.3),
		k.cylinder(tx + 12, y + 14, 5.2, top + 1, 4, P, 32, 2),
	];

	return [
		tableCard(x, ["Traveller", "reviews"], "navigation"),
		...dish.map((paths) => tinted(paths, "navigation")),
		D([at(tx + 12, y + 14, top + 5.8)], { size: 1.3, tone: "hi" }),
		tinted(k.cylinder(tx + 26, y + 15, 4.6, top, 0.9, P, 28, 0.3), "navigation"),
		L(k.ring(tx + 26, y + 15, 3, top + 0.9, P, 24), { tone: "lo" }),
		post(tx + 34, y + 11, 1.5, top, 4.4, "hi"),
	].join("");
}

/**
 * The door's frame, with the note above it: the link's `prefetch` value. The trip's name lies on the
 * carpet, inside its border and left of the open door.
 */
function doorway(x: number, link: Stage) {
	const { w, h } = DOOR;
	const dx = x + DOOR.x;

	return [
		box(dx - 2.4, FRONT - 1, 2.4, 3, 0, h, "mid", 0.2),
		box(dx + w, FRONT - 1, 2.4, 3, 0, h, "mid", 0.2),
		box(dx - 7, FRONT - 1, w + 14, 3, h, 13, "hi", 0.4),
		`<text class="tint" data-part="${link}" transform="${front(dx + w / 2, FRONT + 2, h + 4.2)}" font-size="6.6" text-anchor="middle">${link}</text>`,
		`<text class="iso-face-text" data-tone="mid" transform="${k.topMatrix([dx + w / 2 - 2, FRONT + 34], 0, P)}" font-size="7" text-anchor="middle">${TRIPS[link]}</text>`,
	].join("");
}

function closedDoor(x: number) {
	const { w, h } = DOOR;
	const dx = x + DOOR.x;
	const y = FRONT + 1.4;
	const panels = [
		[5, 5, w - 10, 17],
		[5, 27, w - 10, 18],
	].map(([px = 0, pz = 0, pw = 0, ph = 0]) => upright(y, frameOf(dx + px, pz, pw, ph), true));

	return [
		box(dx, FRONT, w, 1.4, 0, h, "mid", 0.2),
		L(panels.join(""), { tone: "lo" }),
		D([at(dx + 2.8, y, 24)], { size: 1.6, tone: "hi" }),
	].join("");
}

/** The same door, swung out into the corridor on its right hinge. */
function openDoor(x: number) {
	const { w, h } = DOOR;
	const dx = x + DOOR.x + w;
	const side = (y0: number, z0: number, d: number, hh: number) =>
		k.pathOf(
			k.pointsAt(
				[
					[dx + 1.4, y0, z0],
					[dx + 1.4, y0 + d, z0],
					[dx + 1.4, y0 + d, z0 + hh],
					[dx + 1.4, y0, z0 + hh],
				],
				P,
			),
			true,
		);

	return [
		box(dx, FRONT + 2, 1.4, w, 0, h, "mid", 0.2),
		L(side(FRONT + 7, 5, w - 10, 17) + side(FRONT + 7, 27, w - 10, 18), { tone: "lo" }),
		D([at(dx + 1.4, FRONT + w - 1, 24)], { size: 1.6, tone: "hi" }),
	].join("");
}

function person(x: number, y: number, shirt: k.Tone) {
	const shadow = k.haloOf(plan(x - 6, y - 4, 12, 8, 4), 0, 0.1, P);
	const out = [`<path class="iso-halo" d="${shadow}" style="filter:blur(3px)"/>`];

	for (const dx of [-2.4, 2.4]) {
		out.push(S(k.slabOf(plan(x + dx - 1.6, y - 3.4, 3.2, 5, 1.2), 0, 1.8, P, 3), { tone: "lo" }));
		out.push(S(k.cylinder(x + dx, y, 1.5, 1.8, 15, P, 14), { tone: "mid", crease: "none" }));
	}

	out.push(
		S(k.slabOf(plan(x - 5.2, y - 2.8, 10.4, 5.6, 2.6), 16.8, 13, P, 6, 0.8), { tone: shirt }),
	);

	for (const dx of [-6.2, 6.2]) {
		out.push(S(k.cylinder(x + dx, y, 1.3, 19, 10, P, 12), { tone: "mid", crease: "none" }));
	}

	out.push(S(k.cylinder(x, y, 1.4, 29.8, 1.6, P, 12), { tone: "mid", crease: "none" }));
	out.push(S(k.cylinder(x, y, 3.4, 31.4, 7, P, 28, 1.4), { tone: "hi" }));

	return out.join("");
}

/** A guest with a suitcase beside them. */
function guest(x: number, y: number) {
	return [
		box(x - 14, y - 2, 6, 4, 1, 11, "mid", 0.6),
		L(
			upright(y, [
				[x - 12.4, 12],
				[x - 12.4, 16],
				[x - 9.6, 16],
				[x - 9.6, 12],
			]),
			{ tone: "mid" },
		),
		person(x, y, "hi"),
	].join("");
}

/** The housekeeper, with an apron, and a trolley of folded towels. */
function housekeeper(x: number, y: number) {
	const cart = { x: x + 11, y: y - 7, w: 24, d: 13 };
	const out = [person(x, y, "lo"), L(upright(y + 2.9, frameOf(x - 3.4, 18, 6.8, 8), true))];

	for (const [cx, cy] of k.corners({ ...cart, r: 0 }, 2)) {
		out.push(post(cx, cy, 1.2, 0, 2.4, "lo"));
	}

	out.push(box(cart.x, cart.y, cart.w, cart.d, 2.4, 1.6));

	for (const [cx, cy] of k.corners({ ...cart, r: 0 }, 1)) {
		out.push(box(cx - 0.6, cy - 0.6, 1.2, 1.2, 4, 13, "lo", 0.1));
	}

	for (const [i, dx] of [2, 2.6, 2].entries()) {
		out.push(box(cart.x + dx, cart.y + 2, 9, 8, 4 + i * 2, 2, "mid", 0.3));
	}

	out.push(box(cart.x, cart.y, cart.w, cart.d, 17, 1.6));

	for (const i of [0, 1, 2]) {
		out.push(box(cart.x + 3 + (i % 2) * 0.6, cart.y + 2.4, 9, 8, 18.6 + i * 1.8, 1.8, "mid", 0.3));
	}

	out.push(post(cart.x + 18, cart.y + 5, 2, 18.6, 5));

	return out.join("");
}

const ROOMS = STAGES.map((link, i) => {
	const x = LEFT + i * ROOM;

	return {
		link,
		x,
		base: divider(x) + emptyRoom(x),
		shell: picture(x) + bed(x),
		table: table(x),
		welcome: welcome(x, TRIPS[link]),
		bedSign: bedCard(x, ["on its way"]),
		dinner: dinner(x),
		tableSign: tableCard(x, ["on its way"]),
		guest: guest(x + GUEST_IN.x, GUEST_IN.y),
		doorway: doorway(x, link),
		closed: closedDoor(x),
		open: openDoor(x),
	};
});
// The housekeeper keeps to the corridor, in front of a room the Step is not about.
const inFrontOf = (room: number) => LEFT + room * ROOM + 62;
const HOUSEKEEPER: Record<Stage, number> = {
	shell: inFrontOf(1),
	prefetch: inFrontOf(2),
	navigation: inFrontOf(1),
};
const KEEPER_Y = 44;
const KEEPERS = [...new Set([...Object.values(HOUSEKEEPER), inFrontOf(0)])];
const ART = {
	building: building(),
	end: divider(LEFT + STAGES.length * ROOM),
	guestOut: guest(LEFT + GUEST_OUT.x, GUEST_OUT.y),
	guestWaiting: guest(LEFT + CORRIDOR.x, CORRIDOR.y),
	keepers: KEEPERS.map((x) => ({ x, art: housekeeper(x, KEEPER_Y) })),
};

// Where each speech bubble points, as a share of the figure.
const pin = (x: number, y: number, z: number): CSSProperties => {
	const [px, py] = k.iso([x, y, z], P);

	return {
		left: `${((px - VIEW.x) / VIEW.w) * 100}%`,
		top: `${((py - VIEW.y) / VIEW.h) * 100}%`,
	};
};

// One colour per kind of content, shared by the notes, the parts and the legend.
const TINT_CSS = `
.iso{--shell:#00696c;--prefetch:#7a3fb0;--navigation:#a04a00}
.dark .iso{--shell:#7dd5d7;--prefetch:#cfa8f5;--navigation:#ffb77a}
.iso [data-part=shell]{--part:var(--shell)}
.iso [data-part=prefetch]{--part:var(--prefetch)}
.iso [data-part=navigation]{--part:var(--navigation)}
.iso .wash{fill:var(--part);fill-opacity:.3}
.iso .tint,.iso .sign{fill:var(--part);font-family:var(--anatomy-mono);font-weight:600}
.iso .sign{fill:var(--anatomy-mid);font-weight:400}
.iso .iso-plate{padding:40px 8px 44px}`;

// Transitions, not keyframes: stepping quickly retargets the fade instead of queueing it.
// Important, so it beats the inline `transition` each part sets.
const motion = "motion-reduce:transition-none!";
const fade = (opacity: number, delay = 0): CSSProperties => ({
	opacity,
	transition: `opacity 400ms ease ${delay}ms`,
});

/** Drawn markup that fades in while `on`. */
function Art({ on, delay, children }: { on: boolean; delay?: number; children: string }) {
	return (
		<g
			className={motion}
			dangerouslySetInnerHTML={{ __html: children }}
			style={fade(on ? 1 : 0, on ? delay : 0)}
		/>
	);
}

/**
 * Three hotel rooms and their corridor. Each room is the page behind one link, and the note over its
 * door is the link's `prefetch` value. The room itself is the shell, the welcome card the part below
 * `prefetch()` and dinner the part below `navigation()`. The guest walking in is the click.
 */
export default function Visualization(props: VisualizationProps) {
	const { stage, rooms, overview, behind, words, readout } = story(props);

	return (
		<figure className="iso flex w-full max-w-[80rem] flex-col items-center gap-6">
			<style href="anatomy-iso-hotel-room" precedence="default">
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
						← → visit the rooms
					</span>
					<span className="iso-plate-corner" data-corner="readout">
						{readout}
					</span>
				</div>
				<SceneWithPanel rows={behind} stage={stage}>
					<div className="relative">
						<svg
							aria-label={`Three hotel rooms. ${words.scene} Now: ${readout}.`}
							className="iso-svg"
							role="img"
							viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
						>
							<g dangerouslySetInnerHTML={{ __html: ART.building }} />
							{rooms.map((room) => (
								<g
									className={motion}
									key={room.link}
									style={fade(overview || room.focus ? 1 : 0.35)}
								>
									<HotelRoom room={room} />
								</g>
							))}
							<g dangerouslySetInnerHTML={{ __html: ART.end }} />
							<Corridor overview={overview} rooms={rooms} />
						</svg>
						<Bubbles stage={stage} />
					</div>
				</SceneWithPanel>
			</div>
			<figcaption className="iso-legend">
				<span className="iso-keys">
					{STAGES.map((part) => (
						<Key color={`var(--${part})`} key={part}>
							{words.keys[part]}
						</Key>
					))}
				</span>
				<span className="iso-caption">
					Each room is the page behind one link, and the note over its door is the link's prefetch
					value. A sign saying “on its way” is a fallback.
				</span>
			</figcaption>
		</figure>
	);
}

/** One room, back to front: the bed's side, then the guest, then the table and the door. */
function HotelRoom({ room }: { room: Room }) {
	const { parts, late, link } = room;
	const art = ROOMS[STAGES.indexOf(link)];

	if (!art) {
		return null;
	}

	const is = (part: Stage, state: PartState) => parts[part] === state;
	// What came after the click fades in after the guest has walked in.
	const delay = (part: Stage) => (late.some((l) => l.part === part) ? 500 : 0);

	return (
		<>
			<g dangerouslySetInnerHTML={{ __html: art.base }} />
			<Art on={is("shell", "here")}>{art.shell}</Art>
			<WallNotes room={room} x={art.x} />
			<Art on={is("prefetch", "waiting")}>{art.bedSign}</Art>
			<Art delay={delay("prefetch")} on={is("prefetch", "here")}>
				{art.welcome}
			</Art>
			<Art on={room.guest}>{art.guest}</Art>
			<Art on={is("shell", "here")}>{art.table}</Art>
			<Art on={is("navigation", "waiting")}>{art.tableSign}</Art>
			<Art delay={delay("navigation")} on={is("navigation", "here")}>
				{art.dinner}
			</Art>
			<g dangerouslySetInnerHTML={{ __html: art.doorway }} />
			<Art on={!room.guest}>{art.closed}</Art>
			<Art on={room.guest}>{art.open}</Art>
		</>
	);
}

/** Under the picture: how long after the click each late part came, or how many were rendered early. */
function WallNotes({ room, x }: { room: Room; x: number }) {
	const line = (i: number, part: Stage | undefined, children: ReactNode) => (
		<text
			className={part ? "tint" : "iso-face-text"}
			data-part={part}
			data-tone="hi"
			fontSize="6.6"
			key={part ?? "count"}
			textAnchor="middle"
			transform={front(x + 74, BACK + 0.4, 58 - i * 9.5)}
		>
			{children}
		</text>
	);

	if (room.renderedEarly !== undefined) {
		return line(0, undefined, `${room.renderedEarly} rendered`);
	}

	return room.late.map(({ part, ms }, i) => line(i, part, `click +${ms} ms`));
}

/** The people outside the rooms: the guest until they walk in, and the housekeeper. */
function Corridor({ rooms, overview }: { rooms: Room[]; overview: boolean }) {
	const focus = rooms.find((room) => room.focus);
	const keeper = focus ? HOUSEKEEPER[focus.link] : inFrontOf(0);

	return (
		<>
			<Art on={focus !== undefined && !focus.guest}>{ART.guestOut}</Art>
			{ART.keepers.map(({ x, art }) => (
				<Art key={x} on={x === keeper}>
					{art}
				</Art>
			))}
			<Art on={overview}>{ART.guestWaiting}</Art>
		</>
	);
}

/** Speech bubbles: HTML over the figure, so the words stay readable at any size. */
function Bubbles({ stage }: { stage: number }) {
	const keeper = (x: number) => pin(x, KEEPER_Y, 42);

	return (
		<>
			<Say at={keeper(inFrontOf(0))} on={stage === stepAt("parts")}>
				Will anyone come?
			</Say>
			<Say at={keeper(HOUSEKEEPER.shell)} on={stage === stepAt("shell")}>
				The note says room only.
			</Say>
			<Say at={keeper(HOUSEKEEPER.shell)} on={stage === stepAt("click")}>
				Welcome! Dinner is coming.
			</Say>
			<Say at={keeper(HOUSEKEEPER.prefetch)} on={stage === stepAt("prefetch")}>
				Card's ready!
			</Say>
			<Say at={keeper(HOUSEKEEPER.navigation)} on={stage === stepAt("navigation")}>
				Dinner is served!
			</Say>
			<Say at={keeper(inFrontOf(0))} on={stage === stepAt("cost")}>
				And if nobody comes?
			</Say>
		</>
	);
}
