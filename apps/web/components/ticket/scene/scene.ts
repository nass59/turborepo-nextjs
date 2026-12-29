import {
	DirectionalLight,
	HemisphereLight,
	Mesh,
	PerspectiveCamera,
	PlaneGeometry,
	Raycaster,
	Scene,
	ShadowMaterial,
	Vector2,
	VSMShadowMap,
	WebGLRenderer,
} from "three";
import type { Ticket } from "@/lib/tickets";
import { ease } from "../../archipelago/flight";
import { disposeAll } from "../../archipelago/scene/build";
import { clamp, mix } from "../../archipelago/terrain";
import { addPaper, stubShape, ticketShape } from "./paper";
import { createPile } from "./pile";
import { copyPrint, createSheet, CUT, type Inks, printBack, printFront, WIDTH } from "./sheet";

type Options = {
	canvas: HTMLCanvasElement;
	context: WebGL2RenderingContext;
	/** The part of the canvas that no words or fields cover: the ticket stays inside. */
	room: HTMLElement;
	/** No movement of its own, for a visitor who asked for less motion: each change shows at once. */
	still: boolean;
	inks: Inks;
	/** The stub came off. */
	onTorn: () => void;
};

export type TicketScene = ReturnType<typeof createTicketScene>;

const LONGEST_FRAME = 0.05;
/** Long enough for everything to reach its place in one step. */
const AT_ONCE = 10;
/** What the ticket takes of the canvas's height, with its shadow, and where its middle is. */
const TAKES = { wide: { share: 0.64, middle: 0.5 }, tall: { share: 0.68, middle: 0.48 } };
/** Let go before this and the stub goes back; after it, the paper gives way. */
const GIVES_WAY = 0.6;

/** What happens to the stub. */
type Hold =
	| { kind: "whole" }
	| { kind: "pulled"; x: number; y: number; goal: number }
	| { kind: "tearing" }
	| { kind: "torn"; seconds: number };

function addLights(scene: Scene) {
	const lamp = new DirectionalLight("#fff6ea", 2.15);
	lamp.position.set(-4.5, 5, 7);
	lamp.castShadow = true;
	lamp.shadow.mapSize.set(1024, 1024);
	Object.assign(lamp.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6, near: 1, far: 22 });
	lamp.shadow.radius = 5;
	lamp.shadow.blurSamples = 8;
	lamp.shadow.bias = -0.0006;
	scene.add(new HemisphereLight("#ffffff", "#fff3dc", 1.8), lamp);
}

/** Invisible, so the page's own colour shows: it only receives the shadows. */
function addTable(scene: Scene) {
	const table = new Mesh(
		new PlaneGeometry(60, 60),
		new ShadowMaterial({ opacity: 0.35, color: "#06222b" }),
	);
	table.receiveShadow = true;
	scene.add(table);
}

/** Draws the ticket in `canvas`, and moves it until `dispose`. Nothing is drawn before the first `show`. */
export function createTicketScene({ canvas, context, room, still, inks, onTorn }: Options) {
	const renderer = new WebGLRenderer({ canvas, context, antialias: true, alpha: true });
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = VSMShadowMap;
	const scene = new Scene();
	const camera = new PerspectiveCamera(28, 1, 0.1, 60);
	addLights(scene);
	addTable(scene);

	const front = createSheet();
	const back = createSheet();
	// It is read once the ticket has turned over.
	back.texture.flipY = false;
	const newStub = () => addPaper(scene, CUT, WIDTH / 2, front.texture, back.texture);
	const main = addPaper(scene, -WIDTH / 2, CUT, front.texture, back.texture);
	let stub = newStub();
	const pile = createPile();

	let shown: { ticket: Ticket; sheet: number } | null = null;
	let hold: Hold = { kind: "whole" };
	/** Each goes from 0 to 1: the tear, the ticket sliding in, turning over, and rising from the table. */
	let torn = 0;
	let arrived = 0;
	let turned = 0;
	let lifted = 0;
	/** The Passenger turned the torn ticket back to its front. */
	let isFrontUp = false;
	let time = 0;
	const pointer = new Vector2();
	const tilt = new Vector2();
	/** Where the ticket lies. On a phone it stands on its end, as you would hold it. */
	let isTall = false;
	let rest = { x: 0, y: 0, size: 1, turn: 0 };

	function finishTear() {
		pile.add(stub, copyPrint(front));
		hold = { kind: "torn", seconds: 0 };
		onTorn();
	}

	function moveTear(seconds: number) {
		if (hold.kind === "tearing") {
			torn += seconds * 1.15;
		} else if (hold.kind === "pulled") {
			torn = ease(torn, hold.goal, 14, seconds);
		} else if (hold.kind === "whole") {
			torn = ease(torn, 0, 8, seconds);
		} else {
			hold.seconds += seconds;
		}

		if (hold.kind !== "torn" && torn >= 0.985) {
			finishTear();
		}
	}

	function placeWide({ group }: typeof main) {
		const away = 1 - arrived;
		group.scale.setScalar(rest.size);
		group.position.set(
			rest.x - away * 9,
			rest.y + away,
			0.1 + lifted * 0.12 + Math.sin(turned * Math.PI) * 1.9 + away * 1.2,
		);
		group.rotation.set(
			-tilt.y * 0.05 + turned * Math.PI,
			tilt.x * 0.06,
			rest.turn * (1 - turned * 1.2) + away * 0.35,
		);
	}

	/** Once torn, it also turns a quarter to be read. */
	function placeTall({ group }: typeof main) {
		const away = 1 - arrived;
		group.scale.setScalar(mix(rest.size, 0.86, turned));
		group.position.set(
			rest.x + turned * 0.53,
			rest.y + away * 9 + turned * 0.75,
			0.1 + lifted * 0.12 + Math.sin(turned * Math.PI) * 1.9 + away * 1.2,
		);
		group.rotation.set(0, 0, 0);
		group.rotateZ(rest.turn * (1 - turned) + away * 0.35);
		group.rotateX(turned * Math.PI);
	}

	function draw(seconds: number) {
		time += seconds;
		moveTear(seconds);
		const since = hold.kind === "torn" ? hold.seconds : 0;
		const breath = still ? 0 : Math.sin(time * 0.9) * 0.03;
		arrived = ease(arrived, 1, 4.2, seconds);
		turned = ease(turned, since > 0.5 && !isFrontUp ? 1 : 0, 4, seconds);
		lifted = ease(lifted, hold.kind === "whole" ? 0 : 1, 6, seconds);
		tilt.lerp(pointer, 1 - Math.exp(-3 * seconds));

		const place = isTall ? placeTall : placeWide;
		main.bend(ticketShape(clamp(torn), clamp(since * 2), breath));
		place(main);

		if (hold.kind !== "torn") {
			stub.bend(stubShape(clamp(torn), breath));
			place(stub);
		}

		pile.draw(seconds, { isTall, edge: (camera.aspect * 2.02) / camera.zoom });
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

	/** Runs while the ticket is on the screen. When `still`, draws only the end of what just changed. */
	function run() {
		cancelAnimationFrame(request);

		if (!shown) {
			return;
		}

		if (still) {
			// The tear first, then what follows from it.
			draw(AT_ONCE);
			draw(AT_ONCE);
		} else if (isInView) {
			last = performance.now();
			request = requestAnimationFrame(frame);
		}
	}

	/** The loop, if it runs, sees a change by itself. */
	const redraw = () => still && run();

	function print() {
		if (shown) {
			printFront(front, shown.ticket, inks);
			printBack(back, shown.ticket, inks, isTall);
		}
	}

	/** Moves the picture to the middle of the room, and makes it smaller when the room is low. */
	function fitRoom(width: number, height: number) {
		const { share, middle } = isTall ? TAKES.tall : TAKES.wide;
		camera.zoom = Math.min(1, room.offsetHeight / (height * share));
		const ticketMiddle = height * (0.5 + (middle - 0.5) * camera.zoom);
		const roomMiddle = room.offsetTop + room.offsetHeight / 2;
		camera.setViewOffset(width, height, 0, ticketMiddle - roomMiddle, width, height);
	}

	function resize() {
		const { clientWidth, clientHeight } = canvas;

		if (clientWidth === 0 || clientHeight === 0) {
			return;
		}

		const wasTall = isTall;
		camera.aspect = clientWidth / clientHeight;
		isTall = camera.aspect < 0.9;
		camera.position.set(0, isTall ? -2 : -2.6, isTall ? 15 : 10.6);
		camera.lookAt(0, isTall ? -0.2 : -0.1, 0);
		fitRoom(clientWidth, clientHeight);
		renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
		renderer.setSize(clientWidth, clientHeight, false);
		rest = isTall
			? { x: 0, y: -0.05, size: 0.9, turn: -Math.PI / 2 + 0.05 }
			: { x: 0.1, y: -0.2, size: Math.min(1.3, camera.aspect * 0.8), turn: -0.06 };

		if (wasTall !== isTall) {
			print();
		}

		// Setting the size clears the canvas.
		if (shown) {
			draw(0);
		}
	}

	const ray = new Raycaster();

	function isOver(event: { clientX: number; clientY: number }, paper: typeof main) {
		const { left, top, width, height } = canvas.getBoundingClientRect();
		const at = new Vector2(
			((event.clientX - left) / width) * 2 - 1,
			1 - ((event.clientY - top) / height) * 2,
		);
		ray.setFromCamera(at, camera);

		return ray.intersectObject(paper.group).length > 0;
	}

	const canPull = (event: { clientX: number; clientY: number }) =>
		(hold.kind === "whole" || hold.kind === "pulled") && isOver(event, stub);

	function grab(event: PointerEvent) {
		if (event.button === 0 && canPull(event)) {
			hold = { kind: "pulled", x: event.clientX, y: event.clientY, goal: 0 };
			canvas.setPointerCapture(event.pointerId);
		}
	}

	function pull(event: PointerEvent) {
		if (hold.kind === "pulled") {
			const distance = Math.hypot(event.clientX - hold.x, event.clientY - hold.y);
			hold.goal = clamp(distance / Math.min(300, canvas.clientWidth / 2));
			redraw();

			return;
		}

		const { left, top, width, height } = canvas.getBoundingClientRect();

		if (!still) {
			pointer.set(
				((event.clientX - left) / width) * 2 - 1,
				1 - ((event.clientY - top) / height) * 2,
			);
		}

		if (hold.kind === "torn") {
			canvas.style.cursor = isOver(event, main) ? "pointer" : "";
		} else {
			canvas.style.cursor = canPull(event) ? "grab" : "";
		}
	}

	function letGo() {
		if (hold.kind === "pulled") {
			hold = hold.goal >= GIVES_WAY ? { kind: "tearing" } : { kind: "whole" };
			redraw();
		}
	}

	function turnOver(event: MouseEvent) {
		// Not the click that ends the pull itself.
		if (hold.kind === "torn" && hold.seconds > 0.5 && isOver(event, main)) {
			isFrontUp = !isFrontUp;
			redraw();
		}
	}

	/** A finger on the stub pulls it; anywhere else, it scrolls the page. */
	function keepFinger(event: TouchEvent) {
		const finger = event.touches[0];

		if (finger && event.touches.length === 1 && canPull(finger)) {
			event.preventDefault();
		}
	}

	const listening = new AbortController();
	const { signal } = listening;
	canvas.addEventListener("pointerdown", grab, { signal });
	canvas.addEventListener("pointermove", pull, { signal });
	canvas.addEventListener("pointerup", letGo, { signal });
	canvas.addEventListener("pointercancel", letGo, { signal });
	canvas.addEventListener("click", turnOver, { signal });
	canvas.addEventListener("touchstart", keepFinger, { signal, passive: false });

	const sizes = new ResizeObserver(resize);
	const views = new IntersectionObserver(([entry]) => {
		isInView = entry?.isIntersecting ?? true;
		run();
	});
	resize();
	sizes.observe(canvas);
	sizes.observe(room);
	views.observe(canvas);

	return {
		/** Prints `ticket`. A new `sheet` number is another piece of paper: it slides in, whole. */
		show(ticket: Ticket, sheet: number) {
			const isFirst = shown === null;
			const isNewSheet = shown?.sheet !== sheet;
			shown = { ticket, sheet };

			if (isNewSheet) {
				if (hold.kind === "torn") {
					stub = newStub();
				}

				hold = { kind: "whole" };
				torn = 0;
				turned = 0;
				arrived = 0;
				isFrontUp = false;
			}

			print();

			if (isFirst || still) {
				run();
			}
		},
		/** Tears the stub off by itself, for whoever pressed the button. */
		tear() {
			if (hold.kind !== "torn") {
				hold = { kind: "tearing" };
				redraw();
			}
		},
		dispose() {
			cancelAnimationFrame(request);
			listening.abort();
			sizes.disconnect();
			views.disconnect();
			pile.dispose();
			front.texture.dispose();
			back.texture.dispose();
			disposeAll(scene);
			renderer.dispose();
		},
	};
}
