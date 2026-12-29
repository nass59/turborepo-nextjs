import "./main.css";
import * as THREE from "three";
import {
	$,
	AIR_ROUTES,
	clamp,
	directFrom,
	ease,
	findIsland,
	ISLANDS,
	loop,
	minutes,
	mix,
	still,
} from "../shared/shared.js";

const W = 5,
	H = 2.15,
	CUT = 1.25; // the stub is what lies right of CUT
const PINK = "#f8d3d4",
	RED = "#d3252f",
	BLACK = "#1f1a1c";

// ---- the printed sheet
const TW = 2400,
	TH = Math.round((TW * H) / W);
const cutAt = ((CUT + W / 2) / W) * TW;
function sheet() {
	const canvas = document.createElement("canvas");
	canvas.width = TW;
	canvas.height = TH;
	const texture = new THREE.CanvasTexture(canvas);
	texture.colorSpace = THREE.SRGBColorSpace;
	texture.anisotropy = 8;

	return { g: canvas.getContext("2d"), texture };
}

const front = sheet(),
	back = sheet();
back.texture.flipY = false;
const mono = (size, bold = 700) => `${bold} ${size}px "B612 Mono"`;
const sans = (size, bold = 700) => `${bold} ${size}px "B612"`;
function text(g, value, x, y, font, color, align = "left", space = "0px") {
	g.font = font;
	g.fillStyle = color;
	g.textAlign = align;
	g.letterSpacing = space;
	g.fillText(value, x, y);
}

/** The fine wavy lines that make a ticket hard to copy. */
function guilloche(g, x0, x1, y0, y1, color) {
	g.save();
	g.beginPath();
	g.rect(x0, y0, x1 - x0, y1 - y0);
	g.clip();
	g.strokeStyle = color;
	g.lineWidth = 1.6;

	for (let k = 0; k < 46; k++) {
		g.beginPath();

		for (let x = x0; x <= x1; x += 8) {
			const p = (x - x0) / 260;
			const y =
				mix(y0, y1, (k + 0.5) / 46) +
				Math.sin(p * 2.1 + k * 0.16) * 60 +
				Math.sin(p * 5.3 - k * 0.09) * 24;
			x === x0 ? g.moveTo(x, y) : g.lineTo(x, y);
		}

		g.stroke();
	}

	g.restore();
}

function edges(g) {
	g.globalCompositeOperation = "destination-out";

	for (const x of [0, TW])
		{for (let y = 34; y < TH; y += 48) (g.beginPath(), g.arc(x, y, 12, 0, 7), g.fill());}
	for (let y = 14; y < TH; y += 27) {(g.beginPath(), g.arc(cutAt, y, 6.5, 0, 7), g.fill());}
	for (const y of [0, TH]) {(g.beginPath(), g.arc(cutAt, y, 34, 0, 7), g.fill());}
	g.globalCompositeOperation = "source-over";
}

function plane(g, x, y, s, color) {
	g.save();
	g.translate(x, y);
	g.scale(s, s);
	g.fillStyle = color;
	g.fill(
		new Path2D(
			"M-52-5H22Q46-5 52 0 46 5 22 5H-52L-58 0zM-4-46H10L14 0 10 46H-4L-10 0zM-54-19H-45L-40 0-45 19H-54L-57 0zM16-30H20V-12H16zM16 12H20V30H16z",
		),
	);
	g.restore();
}

function printFront(trip) {
	const { g, texture } = front;
	const { a, b, who, number } = trip;
	g.clearRect(0, 0, TW, TH);
	g.fillStyle = PINK;
	g.fillRect(0, 0, TW, TH);
	guilloche(g, 0, TW, 190, TH - 0, "#ef9da3");
	g.fillStyle = RED;
	g.fillRect(0, 0, TW, 168);
	text(g, "NEXT AIRLINES", 70, 116, sans(88), PINK, "left", "-3px");
	text(g, "Passenger ticket", cutAt - 60, 106, sans(44, 400), PINK, "right");
	text(g, "Stub", cutAt + 60, 106, sans(44, 400), PINK);
	text(g, a.code, 60, 560, sans(370), RED, "left", "-22px");
	text(g, b.code, cutAt - 70, 560, sans(370), RED, "right", "-22px");
	plane(g, cutAt / 2 + 4, 432, 1.5, RED);
	const cells = [
		["Passenger", who || "ANYONE", 0.36],
		["Flight", number, 0.17],
		["Date", trip.date, 0.19],
		["Minutes", String(trip.minutes), 0.14],
		["Seat", trip.seat, 0.14],
	];
	let x = 66;
	const wide = cutAt - 132;
	g.strokeStyle = RED;
	g.lineWidth = 5;
	g.strokeRect(66, 660, wide, 210);

	for (const [label, value, share] of cells) {
		text(g, label, x + 20, 706, sans(32, 400), RED);

		if (x > 66) {(g.beginPath(), g.moveTo(x, 660), g.lineTo(x, 870), g.stroke());}
		// Overprinted by an old machine: a little off the line.
		text(
			g,
			value.toUpperCase().slice(0, 18),
			x + 20,
			812,
			mono(value.length > 12 ? 48 : 66),
			BLACK,
		);
		x += wide * share;
	}

	text(g, `${a.name.toUpperCase()} TO ${b.name.toUpperCase()}`, 70, 962, mono(46), BLACK);
	text(g, "Good for one flight on any day", cutAt - 66, 960, sans(34, 400), RED, "right");
	text(g, b.code, cutAt + 52, 420, sans(230), RED, "left", "-14px");
	text(g, `FROM ${a.code}`, cutAt + 60, 530, mono(56), BLACK);
	text(g, number, cutAt + 60, 612, mono(56), BLACK);
	text(g, `SEAT ${trip.seat}`, cutAt + 60, 694, mono(56), BLACK);

	for (let i = 0, bx = cutAt + 60; bx < TW - 80; i++) {
		const bw = 5 + ((i * 7 + number.charCodeAt(3) * i) % 5) * 5;
		g.fillStyle = i % 2 ? PINK : BLACK;
		g.fillRect(bx, 770, bw, 190);
		bx += bw;
	}

	edges(g);
	texture.needsUpdate = true;
}

function printBack({ b }) {
	const { g, texture } = back;
	g.clearRect(0, 0, TW, TH);
	g.fillStyle = "#fbe9e4";
	g.fillRect(0, 0, TW, TH);
	guilloche(g, 0, TW, 0, TH, "#f6cfcc");
	const wide = cutAt - 140;
	let size = 300;
	g.letterSpacing = "-12px";

	do {g.font = sans((size -= 8));}
	while (g.measureText(b.name).width > wide);
	text(g, b.name, 64, 330, sans(size), RED, "left", "-12px");
	const phone = innerWidth < innerHeight * 0.9,
		body = phone ? 82 : 60;
	g.font = sans(body, 400);
	let line = "",
		y = 470;

	for (const word of `${b.description} `.split(" ")) {
		g.letterSpacing = "-1px";

		if (g.measureText(`${line} ${word}`).width > wide || !word) {
			text(g, line.trim(), 70, y, sans(body, 400), BLACK, "left", "-1px");
			line = "";
			y += body * 1.32;
		}

		line += ` ${word}`;
	}

	if (!phone) {b.highlights.forEach((h, i) => text(g, h, 70, 800 + i * 76, mono(48), RED));}
	edges(g);
	texture.needsUpdate = true;
}

// ---- the paper
const canvas = $("canvas");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60);
scene.add(new THREE.HemisphereLight("#ffffff", "#e6b8b0", 1.7));
const lamp = new THREE.DirectionalLight("#fff3e4", 2.3);
lamp.position.set(-4.5, 5, 7);
lamp.castShadow = true;
lamp.shadow.mapSize.set(2048, 2048);
Object.assign(lamp.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6, near: 1, far: 22 });
lamp.shadow.radius = 9;
lamp.shadow.blurSamples = 16;
lamp.shadow.bias = -0.0006;
scene.add(lamp);
const table = new THREE.Mesh(
	new THREE.PlaneGeometry(60, 60),
	new THREE.ShadowMaterial({ opacity: 0.42, color: "#02140e" }),
);
table.receiveShadow = true;
scene.add(table);

const SX = 40,
	SY = 26;
/** A piece of the sheet from x0 to x1, printed on both sides. */
function piece(x0, x1, map = front.texture, mapBack = back.texture) {
	const geometry = new THREE.PlaneGeometry(x1 - x0, H, SX, SY);
	const flat = geometry.attributes.position.array.slice();

	for (let i = 0; i < flat.length; i += 3) {
		flat[i] += (x0 + x1) / 2;
		geometry.attributes.uv.setXY(i / 3, (flat[i] + W / 2) / W, (flat[i + 1] + H / 2) / H);
	}

	const group = new THREE.Group();
	const look = { roughness: 0.92, alphaTest: 0.5 };
	const a = new THREE.Mesh(
		geometry,
		new THREE.MeshStandardMaterial({ map, side: THREE.FrontSide, ...look }),
	);
	const b = new THREE.Mesh(
		geometry,
		new THREE.MeshStandardMaterial({ map: mapBack, side: THREE.BackSide, ...look }),
	);
	a.castShadow = b.castShadow = true;
	a.material.shadowSide = THREE.DoubleSide;
	group.add(a, b);
	scene.add(group);

	return { geometry, flat, group, a, b };
}

/** Bends a piece: `shape(x, y)` gives how far each point moves in x, y and z. */
function bend(part, shape) {
	const p = part.geometry.attributes.position;

	for (let i = 0; i < p.count; i++) {
		const x = part.flat[i * 3],
			y = part.flat[i * 3 + 1];
		const [dx, dy, dz] = shape(x, y);
		p.setXYZ(i, x + dx, y + dy, dz);
	}

	p.needsUpdate = true;
	part.geometry.computeVertexNormals();
}

const main = piece(-W / 2, CUT);
let stub = piece(CUT, W / 2);
const pile = [];

// ---- state
const from = $("#from"),
	to = $("#to"),
	who = $("#who"),
	button = $("#tear");
const direct = (slug) => directFrom(slug);
from.innerHTML = ISLANDS.map((i) => `<option value="${i.slug}">${i.name}</option>`).join("");
let trip,
	torn = 0,
	pulling = null,
	gone = null,
	flipped = 0,
	arrive = 0;
function fillTo(want) {
	const list = direct(from.value);
	to.innerHTML = list.map((i) => `<option value="${i.slug}">${i.name}</option>`).join("");
	to.value = list.some((i) => i.slug === want) ? want : list[0].slug;
}

function issue(slideIn = true) {
	const a = findIsland(from.value),
		b = findIsland(to.value);
	const n = AIR_ROUTES.findIndex((pair) => pair.includes(a.slug) && pair.includes(b.slug));
	trip = {
		a,
		b,
		who: who.value.trim(),
		number: `NX${100 + n * 10 + ISLANDS.indexOf(b)}`,
		minutes: minutes(a.slug, b.slug),
		seat: `${1 + ((n * 3) % 9)}${"ACDF"[n % 4]}`,
		date: new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short" }).toUpperCase(),
	};
	printFront(trip);
	printBack(trip);

	if (slideIn) {arrive = still ? 1 : 0;}
	$("#said").textContent = `Ticket from ${a.name} to ${b.name}, ${trip.minutes} minutes.`;
}

function fresh() {
	if (!gone) {return;}
	gone = null;
	torn = 0;
	flipped = 0;
	turn = 0;
	stub = piece(CUT, W / 2);
	button.textContent = "Tear off the stub";
	issue();
}

from.addEventListener("change", () => {
	fillTo(to.value);
	gone ? fresh() : issue();
});
to.addEventListener("change", () => (gone ? fresh() : issue()));
who.addEventListener("input", () => {
	trip.who = who.value.trim();
	printFront(trip);
});
$("#desk").addEventListener("submit", (e) => e.preventDefault());
button.addEventListener("click", () => (gone ? fresh() : (pulling = { auto: true })));
function finish() {
	pulling = null;
	// The stub keeps its own print: the sheet is about to be printed again.
	const copy = document.createElement("canvas");
	copy.width = TW / 2;
	copy.height = TH / 2;
	copy.getContext("2d").drawImage(front.g.canvas, 0, 0, TW / 2, TH / 2);
	const map = new THREE.CanvasTexture(copy);
	map.colorSpace = THREE.SRGBColorSpace;
	stub.a.material.map = map;
	const n = pile.length;
	// Turn it about its own middle from now on.
	const middle = (CUT + W / 2) / 2;
	stub.shift = middle;
	gone = { from: stub.group.position.clone(), age: 0 };
	pile.push({
		part: stub,
		map,
		age: 0,
		turn: ((n * 47) % 34) * 0.02 - 0.3,
		x: ((n * 31) % 9) * 0.05,
		y: ((n * 53) % 7) * 0.05,
		depth: 0.02 + n * 0.012,
	});

	if (pile.length > 8) {
		const old = pile.shift();
		scene.remove(old.part.group);
		old.map.dispose();
	}

	button.textContent = "Print another ticket";
	$("#said").textContent = `${trip.b.name}. ${trip.b.description}`;
}

// ---- hands
const pointer = new THREE.Vector2(9, 9),
	ray = new THREE.Raycaster();
const aim = (e) => {
	pointer.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
	ray.setFromCamera(pointer, camera);
};

canvas.addEventListener("pointerdown", (e) => {
	aim(e);

	if (!gone && ray.intersectObject(stub.group).length) {
		pulling = { x: e.clientX, y: e.clientY };
		canvas.setPointerCapture(e.pointerId);
	} else if (gone && ray.intersectObject(main.group).length) {flipped = flipped ? 0 : 1;}
});
canvas.addEventListener("pointermove", (e) => {
	aim(e);

	if (pulling && !pulling.auto)
		{pulling.goal = clamp(
			Math.hypot(e.clientX - pulling.x, e.clientY - pulling.y) / Math.min(300, innerWidth * 0.5),
		);}
	else
		{canvas.style.cursor = (gone ? ray.intersectObject(main.group) : ray.intersectObject(stub.group))
			.length
			? "grab"
			: "";}
});
const release = () => {
	if (pulling && !pulling.auto) {pulling = { back: true };}
};

canvas.addEventListener("pointerup", release);
canvas.addEventListener("pointercancel", release);

let tall = false,
	rest = { x: 0, y: 0, scale: 1, turn: 0 };
function resize() {
	renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
	renderer.setSize(innerWidth, innerHeight, false);
	camera.aspect = innerWidth / innerHeight;
	tall = camera.aspect < 0.9;
	camera.position.set(0, tall ? -2 : -2.6, tall ? 15 : 10.6);
	camera.lookAt(0, tall ? -0.2 : -0.1, 0);
	camera.updateProjectionMatrix();
	// On a phone the ticket stands on its end, as you would hold it.
	rest = tall
		? { x: 0, y: -0.05, scale: 0.9, turn: -Math.PI / 2 + 0.05 }
		: { x: 0.1, y: -0.2, scale: Math.min(1.3, camera.aspect * 0.8), turn: -0.06 };
}

addEventListener("resize", resize);

let turn = 0,
	lift = 0,
	tilt = { x: 0, y: 0 };
function frame(dt, time) {
	arrive = ease(arrive, 1, 4.2, dt);
	turn = ease(turn, gone && gone.age > 0.5 ? (flipped ? 0 : 1) : 0, 4, dt);

	if (gone) {gone.age += dt;}
	if (pulling?.auto) {torn = still ? 1 : torn + dt * 1.15;}
	else if (pulling?.back) {
		torn = ease(torn, 0, 8, dt);

		if (torn < 0.01) {pulling = null;}
	} else if (pulling) {torn = ease(torn, pulling.goal ?? 0, 14, dt);}
	if (!gone && torn >= 0.985) {finish();}

	const t = clamp(torn);
	lift = ease(lift, pulling || gone ? 1 : 0, 6, dt);
	tilt.x = ease(tilt.x, still ? 0 : clamp(pointer.x, -1, 1), 3, dt);
	tilt.y = ease(tilt.y, still ? 0 : clamp(pointer.y, -1, 1), 3, dt);
	const breathe = still ? 0 : Math.sin(time * 0.9) * 0.03;
	const paper = (x, y) =>
		0.09 +
		0.055 * x * x * (1 + breathe * 4) +
		0.05 * Math.sin(x * 1.3 + y * 0.8 + 0.6) +
		0.02 * y * x;
	bend(main, (x, y) => {
		const near = Math.max(0, 1 - (CUT - x) / 0.7) ** 2;
		const v = (y + H / 2) / H,
			open = clamp(t * 1.25 - v);

		return [0, 0, paper(x, y) + near * open * 0.25 * (gone ? Math.max(0, 1 - gone.age * 2) : 1)];
	});

	if (!gone)
		{bend(stub, (x, y) => {
			const v = (y + H / 2) / H,
				u = (x - CUT) / (W / 2 - CUT);
			const open = Math.max(0, t * 1.25 - v); // it tears from the bottom up
			const roll = open * 0.95;
			return [
				open * 0.42 + Math.sin(roll) * 0.1,
				-open * 0.1,
				paper(x, y) + open * (0.75 + u * 0.35) + open * open * 0.35,
			];
		});}

	for (const part of [main, stub]) {
		if (part === stub && gone) {continue;}
		const g = part.group;
		g.scale.setScalar(rest.scale);
		g.position.set(
			rest.x + (1 - arrive) * (tall ? 0 : -9),
			rest.y + (1 - arrive) * (tall ? 9 : 1),
			0.1 + lift * 0.12 + Math.sin(turn * Math.PI) * 1.9 + (1 - arrive) * 1.2,
		);
		g.rotation.set(
			-tilt.y * 0.05 + turn * Math.PI,
			tilt.x * 0.06,
			rest.turn * (1 - turn * 2 * (tall ? 0 : 0.6)) + (1 - arrive) * 0.35,
		);

		if (tall && turn > 0)
			{(g.rotation.set(0, 0, 0),
				g.scale.setScalar(mix(rest.scale, 0.86, turn)),
				g.rotateZ(rest.turn * (1 - turn)),
				g.rotateX(turn * Math.PI),
				(g.position.x += turn * 0.53),
				(g.position.y += turn * 0.75));}
	}

	// Torn stubs stay on the table.
	pile.forEach((s, i) => {
		s.age += dt;
		const k = still ? 1 : 1 - (1 - clamp(s.age / 0.9)) ** 3;
		const g = s.part.group;
		const goal = tall
			? [0.75 - s.x, -1.85 + s.y]
			: [Math.min(4.2, camera.aspect * 2.02) - s.x, 1.35 - s.y];
		s.start ??= {
			p: g.position.clone(),
			r: g.rotation.z,
			flat: s.part.geometry.attributes.position.array.slice(),
		};
		const small = mix(rest.scale, tall ? 0.7 : 0.8, k);
		g.scale.setScalar(small);
		const r = mix(s.start.r, s.turn + (tall ? -1.3 : 0.1), k);
		g.rotation.set(0, 0, r);
		const m = s.part.shift * small * k;
		g.position.set(
			mix(s.start.p.x, goal[0], k) - Math.cos(r) * m,
			mix(s.start.p.y, goal[1], k) - Math.sin(r) * m,
			mix(s.start.p.z, s.depth, k) + Math.sin(k * Math.PI) * 0.9,
		);

		if (s.age < 1.2) {
			const p = s.part.geometry.attributes.position;

			for (let j = 0; j < p.count; j++) {
				const x = s.part.flat[j * 3],
					y = s.part.flat[j * 3 + 1];
				p.setXYZ(
					j,
					mix(s.start.flat[j * 3], x, k),
					mix(s.start.flat[j * 3 + 1], y, k),
					mix(s.start.flat[j * 3 + 2], 0.02 + 0.08 * (x - s.part.shift) ** 2 + 0.03 * y * y, k),
				);
			}

			p.needsUpdate = true;
			s.part.geometry.computeVertexNormals();
		}

		g.renderOrder = i;
	});
	renderer.render(scene, camera);
}

Promise.all(
	["400 20px B612", "700 20px B612", '700 20px "B612 Mono"'].map((f) => document.fonts.load(f)),
).then(() => {
	from.value = "maravelle";
	fillTo("montalba");
	resize();
	issue();
	loop(frame);
});
