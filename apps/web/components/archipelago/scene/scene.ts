import { Color, PerspectiveCamera, Plane, Raycaster, Scene, Vector3, WebGLRenderer } from "three";
import { ISLANDS, type IslandSlug } from "@/lib/islands";
import { type Course, ease, fly, type Flying } from "../flight";
import { DAY, MORNING, NIGHT } from "../hours";
import { AT_REST, openingAt, placeWhileOpening } from "../opening";
import { clamp, SHAPES } from "../terrain";
import { AT, namePoint, WHOLE_MAP, WIDE_FROM } from "../view";
import { disposeAll } from "./build";
import { addDaylight } from "./daylight";
import { addLand } from "./land";
import { addLighthouse } from "./lighthouse";
import { addMarkBoats } from "./mark-boats";
import { addPlane } from "./plane";
import { pointerOn } from "./pointer";
import { addSea } from "./sea";
import { addBoats, addClouds } from "./traffic";

/** What the visitor looks at: the whole map, one Island, or the plane they steer. */
export type Watching = "map" | "plane" | IslandSlug;

type Options = {
	canvas: HTMLCanvasElement;
	context: WebGL2RenderingContext;
	/** The top of each Island's page, by day and by night. */
	fields: Record<IslandSlug, { day: string; night: string }>;
	/** One picture that doesn't move, for a visitor who asked for less motion. */
	still: boolean;
	/** Where an Island's name shows now, in the shares of `project`, or null when it is out of view. */
	onName: (slug: IslandSlug, place: { x: number; y: number } | null) => void;
	/** The visitor pressed an Island. */
	onPick: (slug: IslandSlug) => void;
	/** The visitor pressed an arrow key. */
	onSteer: () => void;
};

export type MapScene = ReturnType<typeof createScene>;

/** Close enough to an Island for the camera to leave the plane and look at it. */
const ARRIVED = 9;
const LONGEST_FRAME = 0.05;

const SIDES: Partial<Record<string, -1 | 1>> = { ArrowLeft: 1, ArrowRight: -1 };

/** The Island at a point of the sea, with a little water around it. */
const islandAt = ({ x, z }: Vector3) =>
	ISLANDS.find(({ slug }) => {
		const { rx, rz } = SHAPES[slug];

		return Math.hypot((x - AT[slug].x) / rx, (z - AT[slug].z) / rz) < 1.2;
	})?.slug;

/** Draws the map in `canvas`, and moves it until `dispose`. Nothing is drawn before the first `setHour`. */
export function createScene({ canvas, context, fields, still, onName, onPick, onSteer }: Options) {
	const renderer = new WebGLRenderer({ canvas, context, antialias: true });
	renderer.shadowMap.enabled = true;
	const scene = new Scene();
	const camera = new PerspectiveCamera(WHOLE_MAP.wide.angle, 1, 0.1, 220);
	const sea = addSea(scene);
	const { windows, islands } = addLand(scene);
	const { beam, light } = addLighthouse(
		islands.find(({ slug }) => slug === "brisa-cay")?.group ?? scene,
	);
	const drift = addClouds(scene);
	const sail = addBoats(scene);
	const showPlane = addPlane(scene);
	// A still map is drawn again when a logo arrives.
	const marks = addMarkBoats(scene, windows, () => still && run());
	const daylight = addDaylight({ scene, sea, windows, beam: light, sails: marks.sails });

	const fieldNow = new Color();
	const fieldAtNight = new Color();

	let watching: Watching = "map";
	/** The Island whose page is about to show, and for how long it has been coming forward. */
	let opening: { slug: IslandSlug; milliseconds: number } | null = null;
	let goal: { x: number; z: number } | null = null;
	let plane: Flying = { x: 3, z: 4, heading: 2.2, turn: 0 };
	let side: -1 | 0 | 1 = 0;
	let wantedHour: number | null = null;
	let hour: number = DAY;
	let time = 0;
	let isWide = true;
	let markSize = 1;
	const wantedMarkSize = () => (watching === "map" && !isWide ? 1.7 : 1);
	const eye = new Vector3();
	const look = new Vector3();
	const wantedEye = new Vector3();
	const wantedLook = new Vector3();

	function course(): Course {
		if (side !== 0) {
			return { kind: "steered", side };
		}

		if (watching !== "map" && watching !== "plane") {
			return { kind: "goal", ...AT[watching], circle: 4.6 };
		}

		if (goal) {
			return { kind: "goal", ...goal, circle: 2.5 };
		}

		return watching === "map" ? { kind: "goal", x: 0, z: -1, circle: 7 } : { kind: "free" };
	}

	/** The chosen Island comes forward, the others make room, and the sea turns to the colour of the page. */
	function open(seconds: number) {
		if (opening) {
			opening.milliseconds += seconds * 1000;
		}

		const share = opening ? openingAt(opening.milliseconds) : 0;

		for (const [i, { slug, group }] of islands.entries()) {
			const rest = AT_REST[i];
			const place = opening ? placeWhileOpening(slug, opening.slug, share) : rest;

			if (place) {
				group.position.set(place.x, 0, place.z);
				group.scale.setScalar(place.size);
				sea.place(slug, place);
			}
		}

		const field = fields[opening?.slug ?? "maravelle"];
		fieldAtNight.set(field.night);
		fieldNow.set(field.day).lerp(fieldAtNight, clamp(hour - DAY, 0, NIGHT - DAY) / (NIGHT - DAY));

		for (const colour of [sea.deep.value, sea.pale.value, sea.haze.value]) {
			colour.lerp(fieldNow, share);
		}
	}

	const watchedIsland = () => (watching === "map" || watching === "plane" ? null : AT[watching]);

	function aimCamera() {
		if (watching === "map") {
			const view = isWide ? WHOLE_MAP.wide : WHOLE_MAP.tall;
			wantedEye.copy(view.eye);
			wantedLook.copy(view.look);

			return;
		}

		const island = watchedIsland();

		if (island && Math.hypot(island.x - plane.x, island.z - plane.z) < ARRIVED) {
			// The card covers the left of a wide screen, and the bottom of a tall one.
			const x = island.x - (isWide ? 2.6 : 0);
			const angle = time * 0.06;
			wantedLook.set(x, isWide ? 0.6 : -1.4, island.z);
			wantedEye.set(
				x + Math.sin(angle) * 14,
				isWide ? 10.5 : 15,
				island.z + Math.cos(angle) * 14 + (isWide ? 1 : 6),
			);

			return;
		}

		const ahead = { x: Math.sin(plane.heading), z: Math.cos(plane.heading) };
		wantedLook.set(plane.x + ahead.x * 4, 2.4, plane.z + ahead.z * 4);
		wantedEye.set(plane.x - ahead.x * 9, 7.6, plane.z - ahead.z * 9);
	}

	const names = ISLANDS.map(({ slug }) => {
		const { x, y, z } = namePoint(slug);

		return { slug, point: new Vector3(x, y, z) };
	});
	const seen = new Vector3();

	function placeNames() {
		for (const { slug, point } of names) {
			seen.copy(point).project(camera);
			const isOut = seen.z > 1 || Math.abs(seen.x) > 1.05 || Math.abs(seen.y) > 1.05;
			// Close up, a name far away is noise, and one at the top would cover the header.
			const isInTheWay =
				watching !== "map" && (camera.position.distanceTo(point) > 40 || seen.y > 0.8);
			const place = { x: (seen.x * camera.aspect) / 2, y: (1 - seen.y) / 2 };
			onName(slug, isOut || isInTheWay || opening ? null : place);
		}
	}

	/** Nothing hides the Island you came to see, or the plane you steer. */
	function clearings() {
		if (watching === "map") {
			return [];
		}

		const island = watchedIsland();
		const aroundPlane = { x: plane.x, z: plane.z, radius: 10 };

		return island ? [aroundPlane, { x: island.x, z: island.z + 2, radius: 8 }] : [aroundPlane];
	}

	function draw(seconds: number) {
		time += seconds;
		plane = fly(plane, course(), seconds, time);
		hour = still ? (wantedHour ?? DAY) : ease(hour, wantedHour ?? DAY, 4, seconds);
		daylight.setHour(clamp(hour, MORNING, NIGHT));
		open(seconds);
		sea.time.value = time;
		showPlane(plane, watching !== "map", seconds, time);
		drift(seconds, clearings());
		sail(time);
		// The whole map is small on a phone.
		markSize = still ? wantedMarkSize() : ease(markSize, wantedMarkSize(), 1.7, seconds);
		marks.move(time, eye, markSize);
		beam.rotation.y = time * 0.7;

		aimCamera();
		eye.lerp(wantedEye, 1 - Math.exp(-1.7 * seconds));
		look.lerp(wantedLook, 1 - Math.exp(-1.7 * seconds));
		camera.position.copy(eye);
		camera.lookAt(look);
		camera.updateMatrixWorld();
		sea.eye.value.copy(eye);
		daylight.lightUp(watching === "map" ? 0 : look.x, watching === "map" ? -2 : look.z);
		renderer.render(scene, camera);
		placeNames();
	}

	let request = 0;
	let last = 0;
	let isInView = true;

	function frame(now: number) {
		draw(clamp((now - last) / 1000, 0, LONGEST_FRAME));
		last = now;
		request = requestAnimationFrame(frame);
	}

	/** Runs only while the map is on the screen: it is the most expensive thing on the page. */
	function run() {
		cancelAnimationFrame(request);

		if (wantedHour === null) {
			return;
		}

		if (still) {
			draw(0);
		} else if (isInView) {
			last = performance.now();
			request = requestAnimationFrame(frame);
		}
	}

	function resize() {
		const { clientWidth, clientHeight } = canvas;

		if (clientWidth === 0 || clientHeight === 0) {
			return;
		}

		const wasWide = isWide;
		camera.aspect = clientWidth / clientHeight;
		isWide = camera.aspect >= WIDE_FROM;
		camera.fov = isWide ? WHOLE_MAP.wide.angle : WHOLE_MAP.tall.angle;
		camera.updateProjectionMatrix();
		renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
		renderer.setSize(clientWidth, clientHeight, false);
		daylight.setHaziness(isWide ? 1.1 : 2.6);

		// A turned phone gets its new view at once.
		if (wasWide !== isWide) {
			jumpToView();
		}

		// Setting the size clears the canvas.
		if (wantedHour !== null) {
			draw(0);
		}
	}

	function jumpToView() {
		aimCamera();
		eye.copy(wantedEye);
		look.copy(wantedLook);
	}

	const ray = new Raycaster();
	const seaLevel = new Plane(new Vector3(0, 1, 0), 0);

	function press(event: MouseEvent) {
		ray.setFromCamera(pointerOn(canvas, event), camera);
		const hit = ray.ray.intersectPlane(seaLevel, new Vector3());

		if (!hit) {
			return;
		}

		const slug = islandAt(hit);

		if (slug) {
			onPick(slug);
		} else if (watchedIsland() === null) {
			goal = { x: clamp(hit.x, -22, 22), z: clamp(hit.z, -24, 20) };
		}
	}

	function steer(event: KeyboardEvent) {
		const pressed = SIDES[event.key];
		const isTyping = event.target instanceof Element && event.target.matches("input, textarea");

		if (!pressed || !isInView || isTyping || event.altKey || event.ctrlKey || event.metaKey) {
			return;
		}

		side = pressed;
		goal = null;

		if (!event.repeat) {
			onSteer();
		}
	}

	const straighten = (event: KeyboardEvent) => {
		if (SIDES[event.key] === side) {
			side = 0;
		}
	};

	const release = () => {
		side = 0;
	};

	const listening = new AbortController();
	const { signal } = listening;
	canvas.addEventListener("click", press, { signal });

	if (!still) {
		addEventListener("keydown", steer, { signal });
		addEventListener("keyup", straighten, { signal });
		// The key can be released in another window.
		addEventListener("blur", release, { signal });
	}

	const sizes = new ResizeObserver(resize);
	const views = new IntersectionObserver(([entry]) => {
		isInView = entry?.isIntersecting ?? true;
		run();
	});
	resize();
	jumpToView();
	markSize = wantedMarkSize();
	sizes.observe(canvas);
	views.observe(canvas);

	return {
		still,
		/** The first call sets the light at once; the next ones go through the hours between. */
		setHour(next: number) {
			const isFirst = wantedHour === null;
			wantedHour = next;

			if (isFirst) {
				hour = wantedHour;
			}

			// The loop, if it runs, sees the new hour by itself.
			if (isFirst || still) {
				run();
			}
		},
		watch(next: Watching) {
			watching = next;
			goal = null;
			opening = null;
		},
		/** Brings an Island forward, for the OPENING_MS before its page shows. */
		open(slug: IslandSlug) {
			opening = { slug, milliseconds: 0 };
		},
		dispose() {
			// A logo that arrives later must not draw again.
			wantedHour = null;
			cancelAnimationFrame(request);
			listening.abort();
			sizes.disconnect();
			views.disconnect();
			disposeAll(scene);
			renderer.dispose();
		},
	};
}
