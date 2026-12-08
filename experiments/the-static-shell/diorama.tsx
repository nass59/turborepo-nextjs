"use client";

import { Html, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import type { VisualizationProps } from "@workspace/trace";
import { type ReactNode, useLayoutEffect, useMemo, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import Store from "./store";
import { ms, type Story, story, TURN_MS, WALK } from "./story";

// The same floor plan as the anatomy store, in its units (x right, y towards the visitor, z up).
const FLOOR = { x: -156, y: -78, w: 320, d: 118 };
const WALL_H = 52;
const DOOR = { x: 40, from: -44 };
const COUNTER = { x: -52, y: 8, w: 104, d: 16 };
const TOP_Z = 32;
const CLERK = [0, -8] as const;
const CUSTOMER = [-40, 33] as const;
const BROWSE = [-120, -16] as const;
const AISLE = -34;
const RACK = [104, -42] as const;
const TIMER = { x: 36, y: 16, r: 6 };
const LAMP = [47, 19] as const;
const POSTER = { y: 8, z: 50, w: 74, h: 30 };

type V3 = [number, number, number];
const U = 20; // plan units per three.js unit
/** A plan point to three.js: y up, the visitor's side towards +z. */
const p = (x: number, y: number, z = 0): V3 => [x / U, z / U, y / U];

const TINT = {
	light: { shell: "#00696c", fallback: "#7a785f", hole: "#f9f506", ink: "#1a1a1a" },
	dark: { shell: "#7dd5d7", fallback: "#cbc998", hole: "#f9f506", ink: "#1a1a1a" },
};
const NEUTRAL = {
	light: {
		floor: "#e7e4dc",
		wall: "#f4f2ed",
		wood: "#d9d4c8",
		metal: "#bdbab2",
		body: "#f8f7f3",
		dark: "#5b5a55",
	},
	dark: {
		floor: "#3a3a37",
		wall: "#4b4a46",
		wood: "#5a5852",
		metal: "#6c6a63",
		body: "#dcdad3",
		dark: "#262624",
	},
};

const subscribeTheme = (change: () => void) => {
	const watch = new MutationObserver(change);
	watch.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
	return () => watch.disconnect();
};
const subscribeMotion = (change: () => void) => {
	const query = window.matchMedia("(prefers-reduced-motion: reduce)");
	query.addEventListener("change", change);
	return () => query.removeEventListener("change", change);
};
const hasWebGL = () => {
	try {
		return Boolean(document.createElement("canvas").getContext("webgl2"));
	} catch {
		return false;
	}
};

/**
 * The computer store as a diorama the visitor can turn: the same story as `?viz=anatomy`, in WebGL.
 * Without WebGL it draws the anatomy store instead.
 */
export default function Diorama(props: VisualizationProps) {
	const s = story(props);
	const dark = useSyncExternalStore(
		subscribeTheme,
		() => document.documentElement.classList.contains("dark"),
		() => false,
	);
	const still = useSyncExternalStore(
		subscribeMotion,
		() => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
		() => false,
	);
	const webgl = useMemo(hasWebGL, []);
	if (!webgl) return <Store {...props} />;
	const theme = dark ? "dark" : "light";

	return (
		<figure className="flex w-full max-w-[56rem] flex-col items-center gap-6">
			<style href="diorama" precedence="default">
				{"@keyframes shop-say{0%{opacity:0}12%,75%{opacity:1}100%{opacity:0}}"}
			</style>
			<div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border bg-card">
				<div
					aria-hidden="true"
					className="pointer-events-none absolute inset-x-4 inset-y-3 z-10 flex flex-col justify-between font-mono text-[0.7rem] text-muted-foreground"
				>
					<div className="flex justify-between">
						<span>Fig 2</span>
						<span>One counter, one visit</span>
					</div>
					<div className="flex justify-between">
						<span>drag to turn · ← → step the request</span>
						<span className="text-foreground">{s.readout}</span>
					</div>
				</div>
				<Canvas
					aria-label={`A computer store in 3D. A visitor asks for the keyboard; the one on show, with its price, is there from the start (${ms(s.shellT)}). The clerk says to wait, walks to the stockroom for this request and comes back to the same counter at ${ms(s.holeT)}. Now: ${s.readout}.`}
					camera={{ position: [9, 8, 11], zoom: 58 }}
					dpr={[1, 2]}
					frameloop="demand"
					orthographic
					role="img"
					shadows
				>
					{/* The scene moves so the camera and the controls both aim at the origin from the first frame. */}
					<group position={p(8, 20, -14)}>
						<Scene s={s} still={still} theme={theme} />
					</group>
					<OrbitControls
						enablePan={false}
						maxAzimuthAngle={1.35}
						maxPolarAngle={1.15}
						maxZoom={110}
						minAzimuthAngle={0.05}
						minPolarAngle={0.6}
						rotateSpeed={0.5}
						minZoom={40}
					/>
				</Canvas>
			</div>
			<figcaption className="max-w-prose text-center text-muted-foreground text-sm">
				The poster on the wall is the page the visitor sees. Teal was made at next build: the
				keyboard on show and its price, there at {ms(s.shellT)}. Olive is the fallback while the
				clerk is away. Yellow is made for this request: the clerk counts in the stockroom and comes
				back to the same counter at {ms(s.holeT)}.
			</figcaption>
		</figure>
	);
}

type Tint = (typeof TINT)["light"];
type Neutral = (typeof NEUTRAL)["light"];

function Scene({ s, still, theme }: { s: Story; still: boolean; theme: "light" | "dark" }) {
	const tint = TINT[theme];
	const c = NEUTRAL[theme];
	const away = s.browsing && s.stage >= 2;
	// Each Step's news glows: the keyboard on show, the "checking" sticker, the box, then the lamp.
	const glow = (stage: number) => (s.stage === stage ? 0.35 : 0);

	// The same L-shaped walks as the anatomy store; coming home retraces them.
	const customer = s.browsing
		? walk([BROWSE[0], CUSTOMER[1]], BROWSE, WALK)
		: walk([BROWSE[0], CUSTOMER[1]], CUSTOMER, s.back);
	const clerk = away ? walk([CLERK[0], AISLE], RACK, WALK) : walk([CLERK[0], AISLE], CLERK, s.back);

	return (
		<>
			<hemisphereLight
				args={[theme === "dark" ? "#8a8a90" : "#ffffff", c.floor, theme === "dark" ? 2.6 : 1.8]}
			/>
			<directionalLight
				castShadow
				intensity={theme === "dark" ? 2.6 : 2.2}
				position={[-6, 12, 8]}
				shadow-camera-bottom={-8}
				shadow-camera-left={-10}
				shadow-camera-right={10}
				shadow-camera-top={8}
				shadow-mapSize={[1024, 1024]}
			/>
			<Room c={c} />
			<Display c={c} glow={glow(1)} tint={tint} />
			<Stockroom c={c} tint={tint} />
			<Counter c={c} />
			<Needle counted={s.counted} still={still} tint={tint} wait={s.wait} />
			<Lamp c={c} on={s.done} tint={tint} />
			<Poster glow={glow(2)} s={s} still={still} />
			<Walker legs={clerk} rest={0} still={still}>
				<Robot c={c} />
				<Fade on={s.holeIn && s.inStock} still={still}>
					<Box color={tint.hole} glow={glow(3)} h={6} plan={[-8, 7, 16, 6]} z={30} />
				</Fade>
				{/* Always mounted: drei drops a sibling Html when one mounts next to it. */}
				<Say at={46} brief on={away}>
					One moment, I'll check.
				</Say>
				<Say at={46} delay={WALK * 2} on={away}>
					<span style={{ color: tint.fallback }}>{s.fallback}</span>
				</Say>
				<Say at={46} delay={s.wait} on={s.holeIn && s.stage === 3}>
					<b className="rounded bg-primary/40 px-1">
						{s.inStock ? `Here's one: ${s.stock}` : `Sorry, ${s.stock}`}
					</b>
				</Say>
			</Walker>
			<Walker legs={customer} rest={Math.PI} still={still}>
				<Person c={c} />
				<Say at={46} on={s.stage === 0}>
					Is the <b style={{ color: tint.shell }}>{s.name}</b> still available?
				</Say>
				<Say at={46} on={s.stage === 4}>
					{s.inStock ? "Great, I'll take it!" : "Oh well, thanks!"}
				</Say>
			</Walker>
		</>
	);
}

// ── Motion: tweens that start from wherever the thing is, so stepping quickly retargets them. ──

type Leg = { to: number[]; at: number; dur: number };
/** An L-shaped walk to `to` via the corner `via`, each leg taking `leg` ms. */
const walk = (
	via: readonly [number, number],
	to: readonly [number, number],
	leg: number,
): Leg[] => [
	{ to: [via[0], via[1]], at: 0, dur: leg },
	{ to: [to[0], to[1]], at: leg, dur: leg },
];
// The anatomy store's cubic-bezier(0.77, 0, 0.175, 1), near enough.
const easeInOut = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);

/** Follows `legs` from the current value; jumps to the end when motion is reduced. */
function useTween(legs: Leg[], still: boolean, apply: (value: number[], heading?: number) => void) {
	const invalidate = useThree((state) => state.invalidate);
	const end = legs.at(-1)?.to ?? [];
	const value = useRef<number[] | null>(null);
	const run = useRef({ from: end, start: 0, legs });
	const key = JSON.stringify(legs);
	useLayoutEffect(() => {
		if (!value.current || still) {
			value.current = end;
			apply(end);
		}
		run.current = { from: [...value.current], start: performance.now(), legs };
		invalidate();
	}, [key, still]);
	useFrame(() => {
		const { from, start, legs: route } = run.current;
		const t = performance.now() - start;
		let at = from;
		let heading: number | undefined;
		for (const leg of route) {
			const k = leg.dur ? Math.min(1, Math.max(0, (t - leg.at) / leg.dur)) : 1;
			const next = at.map((v, i) => v + ((leg.to[i] ?? v) - v) * easeInOut(k));
			if (k > 0 && k < 1)
				heading = Math.atan2((leg.to[0] ?? 0) - (at[0] ?? 0), (leg.to[1] ?? 0) - (at[1] ?? 0));
			at = next;
		}
		value.current = at;
		apply(at, heading);
		const last = route.at(-1);
		if (last && t < last.at + last.dur) invalidate();
	});
}

function Walker({
	legs,
	still,
	rest,
	children,
}: {
	legs: Leg[];
	still: boolean;
	rest: number;
	children: ReactNode;
}) {
	const group = useRef<THREE.Group>(null);
	const body = useRef<THREE.Group>(null);
	const invalidate = useThree((state) => state.invalidate);
	useTween(legs, still, ([x = 0, y = 0], heading) => {
		group.current?.position.set(...p(x, y));
		if (!body.current) return;
		// Face the way they walk; at rest, turn to `rest` (0 faces the visitor's side), the short way round.
		const turn = body.current.rotation;
		const left = Math.atan2(
			Math.sin((heading ?? rest) - turn.y),
			Math.cos((heading ?? rest) - turn.y),
		);
		turn.y += still ? left : left * 0.2;
		if (Math.abs(left) > 0.01) invalidate();
	});
	return (
		<group ref={group}>
			<group ref={body}>{children}</group>
		</group>
	);
}

function Fade({
	on,
	still,
	delay = 0,
	children,
}: {
	on: boolean;
	still: boolean;
	delay?: number;
	children: ReactNode;
}) {
	const group = useRef<THREE.Group>(null);
	useTween([{ to: [on ? 1 : 0], at: on ? delay : 0, dur: 300 }], still, ([o = 0]) => {
		group.current?.traverse((part) => {
			const material = (part as THREE.Mesh).material as THREE.Material | undefined;
			if (!material) return;
			material.transparent = true;
			material.opacity = o;
		});
		if (group.current) group.current.visible = o > 0.01;
	});
	return <group ref={group}>{children}</group>;
}

/** A speech bubble over a character's head, in HTML so the words stay sharp. */
function Say({
	at,
	on,
	delay = 0,
	brief = false,
	children,
}: {
	at: number;
	on: boolean;
	delay?: number;
	brief?: boolean;
	children: ReactNode;
}) {
	if (!children) return null;
	return (
		<Html center position={p(0, 0, at + 8)} zIndexRange={[20, 10]}>
			<p
				className={`pointer-events-none whitespace-nowrap rounded-lg border bg-card px-2 py-1 text-foreground text-xs shadow-md transition-opacity duration-300 motion-reduce:transition-none ${brief && on ? "animate-[shop-say_1.6s_ease_forwards] motion-reduce:hidden" : ""}`}
				style={
					brief ? { opacity: 0 } : { opacity: on ? 1 : 0, transitionDelay: `${on ? delay : 0}ms` }
				}
			>
				{children}
			</p>
		</Html>
	);
}

// ── The set: boxes and cylinders in plan units. ──

/** A block on the floor plan: `plan` is [x, y, w, d], from height `z` up by `h`. */
function Box({
	plan: [x, y, w, d],
	z = 0,
	h,
	color,
	glow = 0,
	shadow = true,
}: {
	plan: [number, number, number, number];
	z?: number;
	h: number;
	color: string;
	glow?: number;
	shadow?: boolean;
}) {
	return (
		<mesh castShadow={shadow} position={p(x + w / 2, y + d / 2, z + h / 2)} receiveShadow>
			<boxGeometry args={[w / U, h / U, d / U]} />
			<meshStandardMaterial
				color={color}
				emissive={color}
				emissiveIntensity={glow}
				roughness={0.8}
			/>
		</mesh>
	);
}

function Cylinder({
	at: [x, y],
	r,
	z = 0,
	h,
	color,
	emissive = 0,
}: {
	at: readonly [number, number];
	r: number;
	z?: number;
	h: number;
	color: string;
	emissive?: number;
}) {
	return (
		<mesh castShadow position={p(x, y, z + h / 2)} receiveShadow>
			<cylinderGeometry args={[r / U, r / U, h / U, 32]} />
			<meshStandardMaterial
				color={color}
				emissive={color}
				emissiveIntensity={emissive}
				roughness={0.6}
			/>
		</mesh>
	);
}

function Room({ c }: { c: Neutral }) {
	const tiles = useMemo(() => {
		const canvas = document.createElement("canvas");
		canvas.width = canvas.height = 64;
		const g = canvas.getContext("2d") as CanvasRenderingContext2D;
		g.fillStyle = c.floor;
		g.fillRect(0, 0, 64, 64);
		g.strokeStyle = c.metal;
		g.globalAlpha = 0.5;
		g.strokeRect(0.5, 0.5, 63, 63);
		const texture = new THREE.CanvasTexture(canvas);
		texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
		texture.repeat.set(FLOOR.w / 22, FLOOR.d / 22);
		texture.colorSpace = THREE.SRGBColorSpace;
		return texture;
	}, [c]);
	return (
		<>
			<mesh position={p(FLOOR.x + FLOOR.w / 2, FLOOR.y + FLOOR.d / 2, -3)} receiveShadow>
				<boxGeometry args={[FLOOR.w / U, 6 / U, FLOOR.d / U]} />
				<meshStandardMaterial map={tiles} roughness={0.9} />
			</mesh>
			<Box color={c.wall} h={WALL_H} plan={[FLOOR.x, FLOOR.y, FLOOR.w, 4]} />
			<Box color={c.wall} h={WALL_H} plan={[FLOOR.x, FLOOR.y + 4, 4, FLOOR.d - 4]} />
			{/* Skirting boards. */}
			<Box color={c.metal} h={3} plan={[FLOOR.x + 4, FLOOR.y + 4, FLOOR.w - 4, 1]} />
			<Box color={c.metal} h={3} plan={[FLOOR.x + 4, FLOOR.y + 5, 1, FLOOR.d - 5]} />
			{/* The doormat where the visitor stands. */}
			<Box color={c.dark} h={0.6} plan={[-58, 27, 36, 12]} shadow={false} />
			{/* The partition to the stockroom, with its doorway. */}
			<Box color={c.wall} h={WALL_H} plan={[DOOR.x, FLOOR.y + 4, 4, DOOR.from - FLOOR.y - 4]} />
			<Box color={c.metal} h={WALL_H} plan={[DOOR.x - 1, DOOR.from, 6, 3]} />
		</>
	);
}

function Display({ c, tint, glow }: { c: Neutral; tint: Tint; glow: number }) {
	const keys = [];
	for (let row = 0; row < 4; row++)
		for (let col = 0; col < 12; col++) keys.push([-134.6 + col * 2.4, -46.8 + row * 2.5]);
	return (
		<>
			<Box color={c.wood} h={16} plan={[-142, -56, 44, 30]} />
			{/* The keyboard on show and its price tag: the product, ready before anyone walks in. */}
			<Box color={tint.shell} glow={glow} h={2.6} plan={[-136, -48, 32, 12]} z={16} />
			{keys.map(([x = 0, y = 0]) => (
				<Box
					color={c.body}
					h={0.8}
					key={`${x}-${y}`}
					plan={[x - 0.9, y - 0.9, 1.8, 1.8]}
					shadow={false}
					z={18.6}
				/>
			))}
			<Box color={tint.shell} glow={glow} h={0.8} plan={[-114, -34, 12, 6]} z={16} />
		</>
	);
}

function Stockroom({ c, tint }: { c: Neutral; tint: Tint }) {
	const rack = { x: 62, y: FLOOR.y + 6, w: 92, d: 14 };
	const shelves = [
		[14, 14, 12, 16, 14],
		[16, 12, 14, 14],
		[12, 16, 14, 12, 14],
	];
	return (
		<>
			{[rack.x, rack.x + rack.w - 2.5].flatMap((x) =>
				[rack.y, rack.y + rack.d - 2.5].map((y) => (
					<Box color={c.metal} h={50} key={`${x}-${y}`} plan={[x, y, 2.5, 2.5]} />
				)),
			)}
			{[2, 18, 34].map((z, shelf) => {
				let x = rack.x + 4;
				return (
					<group key={z}>
						<Box color={c.metal} h={1.6} plan={[rack.x, rack.y, rack.w, rack.d]} z={z} />
						{(shelves[shelf] ?? []).map((w, i) => {
							const box = (
								<Box
									color={i % 2 ? tint.hole : "#e3df2a"}
									h={9 + ((i + shelf) % 3) * 2}
									key={x}
									plan={[x, rack.y + 2, w - 1.5, rack.d - 4]}
									z={z + 1.6}
								/>
							);
							x += w;
							return box;
						})}
					</group>
				);
			})}
		</>
	);
}

function Counter({ c }: { c: Neutral }) {
	return (
		<>
			<Box color={c.wood} h={TOP_Z - 2} plan={[COUNTER.x, COUNTER.y, COUNTER.w, COUNTER.d]} />
			<Box
				color={c.metal}
				h={2}
				plan={[COUNTER.x - 1.5, COUNTER.y - 1.5, COUNTER.w + 3, COUNTER.d + 3]}
				z={TOP_Z - 2}
			/>
			{/* A till: drawer, body and keys. */}
			<Box color={c.dark} h={3} plan={[-46, 10, 18, 12]} z={TOP_Z} />
			<Box color={c.metal} h={5} plan={[-44, 12, 14, 8]} z={TOP_Z + 3} />
			{/* The wait timer's face. */}
			<Cylinder at={[TIMER.x, TIMER.y]} color={c.body} h={2.4} r={TIMER.r + 1} z={TOP_Z} />
		</>
	);
}

/** The timer's needle turns as far as the Trace says the stock took: 0.9 of a turn for a 900 ms Run. */
function Needle({
	counted,
	wait,
	still,
	tint,
}: {
	counted: number;
	wait: number;
	still: boolean;
	tint: Tint;
}) {
	const pivot = useRef<THREE.Group>(null);
	useTween([{ to: [(counted / TURN_MS) * Math.PI * 2], at: 0, dur: wait }], still, ([a = 0]) => {
		if (pivot.current) pivot.current.rotation.y = -a;
	});
	return (
		<group position={p(TIMER.x, TIMER.y, TOP_Z + 2.6)} ref={pivot}>
			<mesh position={[0, 0, -(TIMER.r - 1.4) / 2 / U]}>
				<boxGeometry args={[0.7 / U, 0.4 / U, (TIMER.r - 1.4) / U]} />
				<meshStandardMaterial color={tint.ink} />
			</mesh>
			<mesh>
				<cylinderGeometry args={[0.9 / U, 0.9 / U, 0.6 / U, 16]} />
				<meshStandardMaterial color={tint.hole} />
			</mesh>
		</group>
	);
}

/** The "served" lamp lights up once the response has ended. */
function Lamp({ c, on, tint }: { c: Neutral; on: boolean; tint: Tint }) {
	return (
		<>
			<Cylinder at={LAMP} color={c.metal} h={1.4} r={2.6} z={TOP_Z} />
			<Cylinder
				at={LAMP}
				color={on ? tint.hole : c.body}
				emissive={on ? 1.2 : 0}
				h={2.4}
				r={1.8}
				z={TOP_Z + 1.4}
			/>
			{on ? (
				<pointLight
					color={tint.hole}
					decay={2}
					distance={4}
					intensity={3}
					position={p(LAMP[0], LAMP[1], TOP_Z + 8)}
				/>
			) : null}
		</>
	);
}

function Robot({ c }: { c: Neutral }) {
	return (
		<>
			<Cylinder at={[0, 0]} color={c.metal} h={3} r={6} />
			<Cylinder at={[0, 0]} color={c.dark} h={8} r={2} z={3} />
			<Cylinder at={[0, 0]} color={c.body} h={18} r={5} z={11} />
			<Cylinder at={[0, 0]} color={c.dark} h={2} r={1.6} z={29} />
			<Cylinder at={[0, 0]} color={c.body} h={8} r={4.2} z={31} />
			{/* The visor, facing where the robot looks. */}
			<Box color={c.dark} h={2.4} plan={[-3, 2.4, 6, 2]} z={34} />
		</>
	);
}

function Person({ c }: { c: Neutral }) {
	return (
		<>
			{[-2.4, 2.4].map((x) => (
				<group key={x}>
					<Box color={c.dark} h={1.8} plan={[x - 1.6, -2, 3.2, 5]} />
					<Cylinder at={[x, 0]} color={c.metal} h={16} r={1.5} z={1.8} />
				</group>
			))}
			<Box color={c.wood} h={15} plan={[-5.2, -2.8, 10.4, 5.6]} z={17} />
			{[-6.2, 6.2].map((x) => (
				<Cylinder at={[x, 0]} color={c.wood} h={12} key={x} r={1.3} z={19} />
			))}
			<Cylinder at={[0, 0]} color={c.body} h={7} r={3.4} z={33.6} />
			<Cylinder at={[0, -0.6]} color={c.dark} h={2.2} r={3.6} z={39.2} />
		</>
	);
}

// ── The page the visitor sees: an ad on the left wall, printed at build, with a stock sticker. ──

const PX = 10; // canvas pixels per plan unit
function paint(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
	const canvas = document.createElement("canvas");
	canvas.width = w * PX;
	canvas.height = h * PX;
	const g = canvas.getContext("2d") as CanvasRenderingContext2D;
	g.scale(PX, PX);
	draw(g);
	const texture = new THREE.CanvasTexture(canvas);
	texture.colorSpace = THREE.SRGBColorSpace;
	texture.anisotropy = 4;
	return texture;
}
const round = (
	g: CanvasRenderingContext2D,
	x: number,
	y: number,
	w: number,
	h: number,
	r: number,
) => {
	g.beginPath();
	g.roundRect(x, y, w, h, r);
};

function Poster({ s, still, glow }: { s: Story; still: boolean; glow: number }) {
	// Printed on white paper, so it keeps its light-theme inks in both themes.
	const tint = TINT.light;
	const ad = useMemo(
		() =>
			paint(POSTER.w, POSTER.h, (g) => {
				g.fillStyle = "#fbfaf6";
				g.fillRect(0, 0, POSTER.w, POSTER.h);
				g.fillStyle = `${tint.shell}22`;
				round(g, 1.5, 1.5, POSTER.w - 3, POSTER.h - 3, 1.2);
				g.fill();
				g.fillStyle = tint.shell;
				g.font = "800 4.4px system-ui, sans-serif";
				g.fillText(s.name, 4, 8);
				g.fillStyle = "#6b6b66";
				g.font = "italic 2.8px system-ui, sans-serif";
				g.fillText("Clicky. Tactile. Yours.", 4, 13);
				g.strokeStyle = tint.shell;
				g.lineWidth = 0.6;
				g.fillStyle = "#fbfaf6";
				round(g, 4, 17, 34, 9.6, 1);
				g.fill();
				g.stroke();
				g.fillStyle = tint.shell;
				for (let row = 0; row < 3; row++)
					for (let col = 0; col < 11; col++)
						g.fillRect(5.55 + col * 2.8, 18.8 + row * 2.2, 1.9, 1.4);
				g.beginPath();
				g.arc(63, 11.5, 6.2, 0, Math.PI * 2);
				g.fill();
				g.fillStyle = "#fbfaf6";
				g.font = "800 4.2px system-ui, sans-serif";
				g.textAlign = "center";
				g.fillText(s.price, 63, 13);
			}),
		[s.name, s.price, tint],
	);
	const sticker = (text: string, fill: string | null, ink: string) =>
		paint(30, 7, (g) => {
			round(g, 0.5, 0.5, 29, 6.4, 1.2);
			g.fillStyle = fill ?? "#fbfaf6";
			g.fill();
			if (!fill) {
				g.setLineDash([1.2, 1.2]);
				g.strokeStyle = ink;
				g.lineWidth = 0.8;
				g.stroke();
			}
			g.fillStyle = ink;
			g.font = `${fill ? 800 : 400} 3.4px system-ui, sans-serif`;
			g.textAlign = "center";
			g.fillText(text, 15, 5);
		});
	const fallback = useMemo(() => sticker(s.fallback, null, tint.fallback), [s.fallback, tint]);
	const stock = useMemo(() => sticker(s.stock, tint.hole, tint.ink), [s.stock, tint]);

	// The wall's inner face at x = FLOOR.x + 4; the poster runs along −y, its top at POSTER.z.
	const wall = FLOOR.x + 4.3;
	const centre = (u: number, v: number) => p(wall, POSTER.y - u, POSTER.z - v);
	const face = [0, Math.PI / 2, 0] as const;
	const tilt = [0, Math.PI / 2, (5 * Math.PI) / 180] as const;
	return (
		<>
			<mesh position={centre(POSTER.w / 2, POSTER.h / 2)} rotation={face}>
				<planeGeometry args={[POSTER.w / U, POSTER.h / U]} />
				<meshStandardMaterial
					emissive="#ffffff"
					emissiveIntensity={0.15}
					map={ad}
					roughness={0.9}
				/>
			</mesh>
			<Fade on={s.shellIn && !s.holeIn} still={still}>
				<mesh
					position={[centre(57, 24)[0] + 0.01, ...centre(57, 24).slice(1)] as V3}
					rotation={tilt}
				>
					<planeGeometry args={[30 / U, 7 / U]} />
					<meshStandardMaterial
						alphaTest={0.01}
						emissive={tint.fallback}
						emissiveIntensity={glow}
						map={fallback}
						transparent
					/>
				</mesh>
			</Fade>
			<Fade delay={s.wait} on={s.holeIn} still={still}>
				<mesh
					position={[centre(57, 24)[0] + 0.02, ...centre(57, 24).slice(1)] as V3}
					rotation={tilt}
				>
					<planeGeometry args={[30 / U, 7 / U]} />
					<meshStandardMaterial alphaTest={0.01} map={stock} transparent />
				</mesh>
			</Fade>
		</>
	);
}
