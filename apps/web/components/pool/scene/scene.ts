import {
	Color,
	DirectionalLight,
	HemisphereLight,
	NeutralToneMapping,
	PerspectiveCamera,
	PMREMGenerator,
	Scene,
	Vector3,
	WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { ease } from "../../archipelago/flight";
import { disposeAll } from "../../archipelago/scene/build";
import { clamp, mix } from "../../archipelago/terrain";
import {
	type Floating,
	homes,
	moveFloats,
	type Pool,
	settle,
	sizeIn,
	type Spot,
} from "../floating";
import { listenToHands, type Swimmer, waterUnder } from "./hands";
import { createInflatables, type Inflatable } from "./inflatables";
import { addWater } from "./water";

type Options = {
	canvas: HTMLCanvasElement;
	context: WebGL2RenderingContext;
	/** The page's words, in the top left corner: the floats stay away from them. */
	words: HTMLElement;
	/** One picture that doesn't move, for a visitor who asked for less motion. */
	still: boolean;
};

export type PoolScene = ReturnType<typeof createPoolScene>;

const LONGEST_FRAME = 0.05;
const SUN_AT = new Vector3(-6, 12, 4);
/** A still picture shows the water at this second. */
const STILL_TIME = 3;

const startFloat = ({ radius, mass, rest }: Inflatable): Floating => ({
	x: 0,
	z: 0,
	vx: 0,
	vz: 0,
	turn: rest,
	spin: 0,
	rest,
	home: { x: 0, z: 0 },
	radius,
	mass,
});

function addLights(scene: Scene, renderer: WebGLRenderer) {
	const studio = new PMREMGenerator(renderer);
	const room = new RoomEnvironment();
	const reflections = studio.fromScene(room, 0.03);
	scene.environment = reflections.texture;
	room.dispose();
	studio.dispose();

	const sun = new DirectionalLight();
	sun.position.copy(SUN_AT);
	const sky = new HemisphereLight("#ffffff", "#86e4d3");
	scene.add(sun, sky);
	const warm = new Color("#fff2d8");
	const moon = new Color("#8ea8ff");

	return {
		/** From 0, the day, to 1, the night. */
		setNight(night: number) {
			sun.color.lerpColors(warm, moon, night);
			sun.intensity = mix(1.9, 0.9, night);
			sky.intensity = mix(0.75, 0.3, night);
			scene.environmentIntensity = mix(0.42, 0.2, night);
		},
		dispose: () => reflections.dispose(),
	};
}

/** Draws the pool in `canvas`, and moves it until `dispose`. Nothing is drawn before the first `setNight`. */
export function createPoolScene({ canvas, context, words, still }: Options) {
	const renderer = new WebGLRenderer({ canvas, context, antialias: true });
	renderer.toneMapping = NeutralToneMapping;
	renderer.toneMappingExposure = 0.95;
	const scene = new Scene();
	const camera = new PerspectiveCamera(30, 1, 0.1, 100);
	const lights = addLights(scene, renderer);
	const swimmers: Swimmer[] = createInflatables().map((inflatable) => ({
		inflatable,
		float: startFloat(inflatable),
	}));
	const floats = swimmers.map(({ float }) => float);
	const water = addWater(scene, floats.length, SUN_AT);

	for (const { inflatable } of swimmers) {
		scene.add(inflatable.group);
	}

	let size = 1;
	let corner: Spot | null = null;
	let wantedNight: number | null = null;
	let night = 0;
	let time = STILL_TIME;

	const listening = new AbortController();
	const holding = still
		? () => null
		: listenToHands({
				canvas,
				camera,
				swimmers,
				signal: listening.signal,
				onPress: ({ x, z }, radius, depth) => water.press(x, z, radius, depth),
			});

	/** Each float bobs, and leans the way it goes. */
	function show({ inflatable: { group }, float }: Swimmer, index: number) {
		const sway = still ? 0 : 0.025;
		group.position.set(float.x, still ? 0 : Math.sin(time * 1.4 + index * 1.7) * 0.05, float.z);
		group.scale.setScalar(size);
		group.rotation.set(
			clamp(float.vz * 0.035, -0.3, 0.3) + Math.sin(time * 1.1 + index) * sway,
			float.turn,
			clamp(-float.vx * 0.035, -0.3, 0.3) + Math.cos(time * 0.9 + index * 2) * sway,
		);
	}

	function stir(seconds: number) {
		const splashes = moveFloats(floats, {
			seconds,
			time,
			isDrifting: true,
			held: holding(),
			words: corner,
		});

		for (const { x, z } of splashes) {
			water.press(x, z, 1, 0.4);
		}

		for (const { x, z, vx, vz, radius } of floats) {
			// Now and then a float at rest makes a ring too, about once a second.
			const ring = Math.random() < 0.02 ? 0.05 : 0;
			water.press(x, z, radius * 1.05, Math.min(0.2, Math.hypot(vx, vz) * 0.035) + ring);
		}

		water.flow(seconds, time);
	}

	function draw(seconds: number) {
		time += seconds;
		night = still ? (wantedNight ?? 0) : ease(night, wantedNight ?? 0, 4, seconds);
		lights.setNight(night);
		water.setNight(night);

		if (seconds > 0) {
			stir(seconds);
		} else {
			water.flow(0, time);
		}

		water.shade(floats);

		for (const [i, swimmer] of swimmers.entries()) {
			show(swimmer, i);
		}

		renderer.render(scene, camera);
	}

	let request = 0;
	let last = 0;
	let isInView = true;

	function frame(now: number) {
		draw(clamp((now - last) / 1000, 0, LONGEST_FRAME));
		last = now;
		request = requestAnimationFrame(frame);
	}

	/** Runs only while the pool is on the screen. */
	function run() {
		cancelAnimationFrame(request);

		if (wantedNight === null) {
			return;
		}

		if (still) {
			draw(0);
		} else if (isInView) {
			last = performance.now();
			request = requestAnimationFrame(frame);
		}
	}

	/** How much of the pool shows, and where the words end on the water. */
	function measure(isTall: boolean): Pool {
		const { left, top, width, height } = canvas.getBoundingClientRect();
		const right = waterUnder(canvas, camera, { clientX: left + width, clientY: top + height / 2 });
		const halfWidth = right?.x ?? 1;
		const box = words.getBoundingClientRect();
		const end = waterUnder(canvas, camera, { clientX: box.right, clientY: box.bottom });
		// A float in front of the words is tall enough to cover them. Beside them, a phone has no room.
		corner = end && { x: isTall ? halfWidth * 2 : end.x, z: end.z + 1 };

		return { halfWidth, isTall };
	}

	function resize() {
		const { clientWidth, clientHeight } = canvas;

		if (clientWidth === 0 || clientHeight === 0) {
			return;
		}

		const isTall = clientWidth / clientHeight < 0.9;
		camera.aspect = clientWidth / clientHeight;
		camera.position.set(0, isTall ? 27 : 19, isTall ? 13 : 11);
		camera.lookAt(0, 0, isTall ? 0.6 : 0.35);
		camera.updateProjectionMatrix();
		camera.updateMatrixWorld();
		water.eye.copy(camera.position);
		renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
		renderer.setSize(clientWidth, clientHeight, false);

		const pool = measure(isTall);
		const places = homes(pool, corner);
		size = sizeIn(pool);

		for (const [i, { inflatable, float }] of swimmers.entries()) {
			float.home = places[i] ?? float.home;
			float.radius = inflatable.radius * size * 0.98;
		}

		settle(floats, corner);

		// Setting the size clears the canvas.
		if (wantedNight !== null) {
			draw(0);
		}
	}

	const sizes = new ResizeObserver(resize);
	const views = new IntersectionObserver(([entry]) => {
		isInView = entry?.isIntersecting ?? true;
		run();
	});
	resize();
	sizes.observe(canvas);
	sizes.observe(words);
	views.observe(canvas);

	return {
		still,
		/** The first call sets the light at once; the next ones let the night fall. */
		setNight(isNight: boolean) {
			const isFirst = wantedNight === null;
			wantedNight = isNight ? 1 : 0;

			if (isFirst) {
				night = wantedNight;
			}

			// The loop, if it runs, sees the change by itself.
			if (isFirst || still) {
				run();
			}
		},
		dispose() {
			cancelAnimationFrame(request);
			listening.abort();
			sizes.disconnect();
			views.disconnect();
			water.dispose();
			lights.dispose();
			disposeAll(scene);
			renderer.dispose();
		},
	};
}
