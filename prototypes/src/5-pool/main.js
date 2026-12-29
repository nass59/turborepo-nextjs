import "./main.css";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { $, clamp, ease, ISLANDS, loop, still } from "../shared/shared.js";

const canvas = $("canvas");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 0.95;
const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
scene.environmentIntensity = 0.42;
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
const sun = new THREE.DirectionalLight("#fff2d8", 1.9);
sun.position.set(-6, 12, 4);
scene.add(sun, new THREE.HemisphereLight("#ffffff", "#27c4dd", 0.75));

// ---- water: a small grid of heights that the floats and the pointer push down
const N = 160,
	SPAN = 40; // cells, and metres they cover
let level = new Float32Array(N * N),
	before = new Float32Array(N * N);
const field = new THREE.DataTexture(level, N, N, THREE.RedFormat, THREE.FloatType);
renderer.getContext().getExtension("OES_texture_float_linear");
field.magFilter = field.minFilter = THREE.LinearFilter;
const cellOf = (v) => (v / SPAN + 0.5) * N;
function press(x, z, r, amount) {
	const cx = cellOf(x),
		cz = cellOf(z),
		cr = (r / SPAN) * N;

	for (let j = Math.max(1, Math.floor(cz - cr)); j < Math.min(N - 1, cz + cr); j++)
		{for (let i = Math.max(1, Math.floor(cx - cr)); i < Math.min(N - 1, cx + cr); i++) {
			const d = Math.hypot(i - cx, j - cz) / cr;
			if (d < 1) level[j * N + i] -= amount * (0.5 + 0.5 * Math.cos(d * Math.PI));
		}}
}

function ripple() {
	for (let j = 1; j < N - 1; j++)
		{for (let i = 1; i < N - 1; i++) {
			const k = j * N + i;
			before[k] =
				((level[k - 1] + level[k + 1] + level[k - N] + level[k + N]) / 2 - before[k]) * 0.978;
		}}
	[level, before] = [before, level];
	field.image.data = level;
	field.needsUpdate = true;
}

const MAX = 11;
const water = new THREE.ShaderMaterial({
	uniforms: {
		field: { value: field },
		time: { value: 0 },
		eye: { value: camera.position },
		span: { value: SPAN },
		tint: { value: new THREE.Color("#12b6d4") },
		shadow: { value: Array.from({ length: MAX }, () => new THREE.Vector4()) },
	},
	vertexShader:
		"varying vec3 w; void main(){ w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }",
	fragmentShader: `
	varying vec3 w; uniform sampler2D field; uniform float time,span; uniform vec3 eye,tint; uniform vec4 shadow[${MAX}];
	float caustic(vec2 p){ vec2 i=p; float c=1.; for(int n=0;n<4;n++){ float t=time*.55*(1.-3.5/float(n+1)); i=p+vec2(cos(t-i.x)+sin(t+i.y),sin(t-i.y)+cos(t+i.x)); c+=1./length(vec2(p.x/(sin(i.x+t)/.005),p.y/(cos(i.y+t)/.005))); } c/=4.; c=1.17-pow(c,1.4); return pow(abs(c),8.); }
	float at(vec2 p){ return texture2D(field,p/span+.5).r; }
	void main(){
		vec2 e=vec2(span/${N}.,0.);
		vec2 s=vec2(at(w.xz-e.xy)-at(w.xz+e.xy),at(w.xz-e.yx)-at(w.xz+e.yx));
		s+=vec2(sin(w.x*1.7+w.z*.8+time*1.1),cos(w.z*1.9-w.x*.6+time*.9))*.035+vec2(sin(w.z*4.1+time*1.7),sin(w.x*3.7-time*1.5))*.014;
		vec3 n=normalize(vec3(s.x*1.6,1.,s.y*1.6));
		vec3 v=normalize(eye-w);
		vec3 r=refract(-v,n,.75);
		vec2 f=w.xz+r.xz/max(-r.y,.2)*2.2;
		vec2 tile=abs(fract(f*.95)-.5); float line=smoothstep(.455,.475,max(tile.x,tile.y));
		vec3 c=mix(tint,tint*1.14+.03,step(.5,fract((floor(f.x*.95)+floor(f.y*.95))*.5))*.35);
		c=mix(c,vec3(.78,.96,.98),line*.38);
		c+=vec3(.75,.95,.85)*min(caustic(mod(f*.62,6.2831)-250.),1.6)*.42;
		float sh=0.; for(int i=0;i<${MAX};i++){ vec2 q=f-shadow[i].xy-vec2(.8,-.2); sh=max(sh,shadow[i].z*smoothstep(shadow[i].z>0.?shadow[i].w*1.25:1.,shadow[i].w*.45,length(q))); }
		c*=1.-sh*.36;
		vec3 h=normalize(v+normalize(vec3(-6.,12.,4.)));
		c+=pow(max(dot(n,h),0.),420.)*1.3;
		c+=smoothstep(.02,.2,length(s))*.07;
		c=mix(c,vec3(.85,.97,1.),pow(1.-max(dot(n,v),0.),4.)*.5);
		gl_FragColor=vec4(c,1.);
		#include <colorspace_fragment>
	}`,
});
scene.add(new THREE.Mesh(new THREE.PlaneGeometry(SPAN, SPAN).rotateX(-Math.PI / 2), water));

// ---- inflatables
const vinyl = (color) =>
	new THREE.MeshPhysicalMaterial({
		color,
		roughness: 0.2,
		clearcoat: 1,
		clearcoatRoughness: 0.06,
		sheen: 0,
	});
const PINK = vinyl("#ff3f8e"),
	LEMON = vinyl("#ffd21f"),
	WHITE = vinyl("#ffffff"),
	ORANGE = vinyl("#ff6a2b"),
	GREEN = vinyl("#2fbf63"),
	BLUE = vinyl("#2b59ff"),
	BROWN = vinyl("#a4552b"),
	DARK = vinyl("#13307a"),
	LIME = vinyl("#a6e23a");
const add = (parent, geometry, material, x = 0, y = 0, z = 0) => {
	const mesh = new THREE.Mesh(geometry, material);
	mesh.position.set(x, y, z);
	parent.add(mesh);

	return mesh;
};

const ball = (r, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 40, 26).scale(sx, sy, sz);
const ring = (R, r) => new THREE.TorusGeometry(R, r, 28, 72).rotateX(Math.PI / 2);
/** A balloon tube along some points, with round ends. */
function tube(parent, points, r, material, y = 0.3) {
	const path = new THREE.CurvePath();
	const v = points.map(([x, z]) => new THREE.Vector3(x, 0, z));
	const soft = 0.42;
	let start = v[0];

	for (let i = 1; i < v.length - 1; i++) {
		const inward = v[i].clone().add(v[i - 1].clone().sub(v[i]).setLength(soft)),
			out = v[i].clone().add(v[i + 1].clone().sub(v[i]).setLength(soft));
		path.add(new THREE.LineCurve3(start, inward));
		path.add(new THREE.QuadraticBezierCurve3(inward, v[i], out));
		start = out;
	}

	path.add(new THREE.LineCurve3(start, v.at(-1)));
	add(parent, new THREE.TubeGeometry(path, 90, r, 26), material, 0, y);

	for (const end of v) {add(parent, ball(r), material, end.x, y, end.z);}
	return parent;
}

const valve = (parent, x, y, z) =>
	add(parent, new THREE.CylinderGeometry(0.07, 0.09, 0.16, 16), WHITE, x, y, z);
const R = 0.5;
const LETTERS = {
	N: [
		[
			[-0.95, 1.4],
			[-0.95, -1.4],
			[0.95, 1.4],
			[0.95, -1.4],
		],
	],
	E: [
		[
			[0.95, -1.4],
			[-0.75, -1.4],
			[-0.75, 1.4],
			[0.95, 1.4],
		],
		[
			[-0.7, 0],
			[0.75, 0],
		],
	],
	X: [
		[
			[-0.95, -1.4],
			[0.95, 1.4],
		],
		[
			[0.95, -1.4],
			[-0.95, 1.4],
		],
	],
	T: [
		[
			[-1.1, -1.4],
			[1.1, -1.4],
		],
		[
			[0, -1.3],
			[0, 1.4],
		],
	],
};
function letter(name, material) {
	const g = new THREE.Group();

	for (const line of LETTERS[name]) {tube(g, line, R, material);}
	valve(g, 0, 0.86, name === "E" ? 0 : name === "T" ? 0.6 : 0);

	return g;
}

const palmTop = (g, x, y, z, s = 1) => {
	for (let i = 0; i < 6; i++) {
		const leaf = add(
			g,
			ball(0.3 * s, 1.9, 0.34, 0.66).translate(0.42 * s, 0, 0),
			i % 2 ? GREEN : LIME,
			x,
			y,
			z,
		);
		leaf.rotation.set(0, (i / 6) * Math.PI * 2, -0.35);
	}
};

const FLOATS = {
	maravelle(g) {
		add(g, ring(1.05, 0.34), WHITE, 0, 0.2);
		const paints = [PINK, LEMON, ORANGE, BLUE, WHITE, PINK, LIME];
		[
			[0, 0, 1.5],
			[-0.62, 0.1, 1],
			[0.62, 0, 1.15],
			[0.1, 0.66, 0.8],
			[-0.35, -0.6, 1.15],
			[0.45, -0.6, 0.9],
			[-0.5, 0.65, 0.55],
		].forEach(([x, z, h], i) => {
			add(g, new THREE.CapsuleGeometry(0.31, h * 0.7, 10, 26), paints[i], x, 0.35 + h * 0.4, z);
			add(g, ball(0.09), DARK, x, 0.35 + h * 0.72, z + 0.27);
		});
	},
	soleya(g) {
		// A sun lounger under a palm.
		for (let i = -3; i <= 3; i++)
			{add(
				g,
				new THREE.CapsuleGeometry(0.23, 1.15, 10, 20).rotateX(Math.PI / 2),
				i % 2 ? LEMON : WHITE,
				i * 0.4,
				0.2,
			);}
		const pillow = add(
			g,
			new THREE.CapsuleGeometry(0.33, 0.85, 10, 24).rotateX(Math.PI / 2),
			PINK,
			-1.3,
			0.48,
		);
		pillow.rotation.z = 0.2;

		for (let i = 0; i < 4; i++) {add(g, ball(0.19), ORANGE, 0.85 + i * 0.05, 0.5 + i * 0.27, 0);}
		palmTop(g, 1, 1.6, 0, 1.15);
	},
	montalba(g) {
		[
			[1.25, 0.36],
			[0.98, 0.35],
			[0.72, 0.33],
			[0.48, 0.3],
		].forEach(([r, t], i) => add(g, ring(r, t), [LIME, GREEN, GREEN, BROWN][i], 0, 0.22 + i * 0.5));
		add(g, ball(0.42, 1, 0.5, 1), ORANGE, 0, 1.92);

		// Lava down three sides, and smoke.
		for (const [a, long] of [
			[1.2, 1.15],
			[2.6, 0.7],
			[-0.6, 0.85],
		]) {
			const lava = add(
				g,
				new THREE.CapsuleGeometry(0.17, long, 10, 20).translate(0, -long / 2, 0),
				ORANGE,
				Math.cos(a) * 0.62,
				1.98,
				Math.sin(a) * 0.62,
			);
			lava.rotation.set(-Math.sin(a) * 0.52, 0, Math.cos(a) * 0.52);
		}

		[
			[0, 2.4, 0, 0.3],
			[0.24, 2.75, -0.1, 0.36],
			[-0.12, 3.05, -0.2, 0.28],
		].forEach(([x, y, z, r]) => add(g, ball(r), WHITE, x, y, z));
	},
	"brisa-cay"(g) {
		add(g, ring(0.98, 0.33), LEMON, 0, 0.18);

		for (let i = 0; i < 6; i++)
			{add(g, ball(0.56 - i * 0.045, 1, 0.62, 1), i % 2 ? WHITE : PINK, 0, 0.3 + i * 0.4);}
		add(g, ball(0.27), LEMON, 0, 2.62);
		add(g, ball(0.33, 1, 0.45, 1), PINK, 0, 2.88);
	},
	cocorane(g) {
		// A cocoa pod, cut open.
		for (let i = 0; i < 9; i++) {
			const a = (i / 9) * Math.PI * 2;
			add(
				g,
				ball(0.42, 3.1, 1, 1),
				i % 2 ? ORANGE : BROWN,
				0,
				0.42 + Math.sin(a) * 0.42,
				Math.cos(a) * 0.5,
			);
		}

		for (let i = -2; i <= 2; i++)
			{add(g, ball(0.25, 1, 0.8, 1.15), WHITE, i * 0.42, 0.98 - Math.abs(i) * 0.06, 0.06);}
		add(g, new THREE.CapsuleGeometry(0.11, 0.4, 8, 14).rotateZ(Math.PI / 2), GREEN, -1.5, 0.45);
	},
	"isla-perdida"(g) {
		// A turtle, as on its beach.
		add(g, ring(0.88, 0.3), LIME, 0, 0.22);
		add(g, ball(0.86, 1, 0.66, 1), GREEN, 0, 0.36);

		for (let i = 0; i < 6; i++)
			{add(
				g,
				ball(0.2, 1, 0.55, 1),
				LEMON,
				Math.cos(i * 1.047) * 0.5,
				0.83,
				Math.sin(i * 1.047) * 0.5,
			);}
		add(g, ball(0.23, 1, 0.55, 1), LEMON, 0, 0.95);
		add(g, ball(0.39), LIME, 1.42, 0.45);

		for (const s of [-1, 1]) {
			add(g, ball(0.07), DARK, 1.68, 0.6, s * 0.19);
			add(g, ball(0.34, 1.6, 0.42, 0.75), LIME, 0.68, 0.2, s * 1.12).rotation.y = -s * 0.7;
			add(g, ball(0.27, 1.4, 0.42, 0.75), LIME, -0.86, 0.2, s * 0.9).rotation.y = s * 0.7;
		}
	},
};
const SIZE = {
	maravelle: 1.4,
	soleya: 1.55,
	montalba: 1.6,
	"brisa-cay": 1.3,
	cocorane: 1.45,
	"isla-perdida": 1.5,
};

const bodies = [];

for (const [i, [name, material]] of [
	["N", PINK],
	["E", LEMON],
	["X", WHITE],
	["T", ORANGE],
].entries())
	{bodies.push({
		group: letter(name, material),
		letter: i,
		r: 1.62,
		mass: 2.4,
		rest: [-0.1, 0.07, -0.06, 0.12][i],
	});}
for (const [i, island] of ISLANDS.entries()) {
	const group = new THREE.Group();
	FLOATS[island.slug](group);
	bodies.push({
		group,
		island,
		spot: i,
		r: SIZE[island.slug],
		mass: 1,
		rest: [0.3, 0.5, 0, 0.2, -0.35, -0.6][i],
	});
}

for (const b of bodies) {
	Object.assign(b, { x: 0, z: 0, vx: 0, vz: 0, turn: b.rest, spin: 0, home: [0, 0], size: 1 });
	b.group.traverse((o) => (o.userData.body = b));
	scene.add(b.group);
}

// ---- where everything rests, and how much of the pool shows
let tall = false,
	unit = 1,
	edge = { x: 10, near: 5, far: -6 };
const ray = new THREE.Raycaster(),
	ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const onWater = (x, y) => {
	ray.setFromCamera(new THREE.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), camera);

	return ray.ray.intersectPlane(ground, new THREE.Vector3());
};

function resize() {
	renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
	renderer.setSize(innerWidth, innerHeight, false);
	camera.aspect = innerWidth / innerHeight;
	tall = camera.aspect < 0.9;
	camera.position.set(0, tall ? 27 : 19, tall ? 13 : 11);
	camera.lookAt(0, 0, tall ? 0.6 : 0.35);
	camera.updateProjectionMatrix();
	camera.updateMatrixWorld();
	const middle = onWater(innerWidth, innerHeight / 2);
	edge = {
		x: middle.x,
		near: onWater(innerWidth / 2, innerHeight).z,
		far: onWater(innerWidth / 2, 0).z,
	};
	unit = tall ? 0.68 : clamp(edge.x / 10.6, 0.7, 1.15);
	const w = edge.x;
	const spots = tall
		? [
				[-0.5, -5.9],
				[0.5, -6.3],
				[-0.5, 2.8],
				[0.55, 2.7],
				[-0.5, 5.6],
				[0.5, 5.6],
			].map(([x, z]) => [x * w, z])
		: [
				[-0.76, 2.6],
				[-0.3, -4.7],
				[0.8, -2.6],
				[0.16, 3.7],
				[0.32, -4.9],
				[0.72, 3],
			].map(([x, z]) => [x * w, z]);

	for (const b of bodies) {
		b.home = b.island
			? spots[b.spot]
			: tall
				? [(b.letter % 2 ? 0.42 : -0.42) * w, b.letter < 2 ? -3.2 : -0.1]
				: [(b.letter - 1.5) * 3.35 * unit, -0.6];

		if (!b.placed) {[b.x, b.z, b.placed] = [b.home[0], b.home[1], true];}
	}
}

addEventListener("resize", resize);
resize();

// ---- choosing
let chosen = null;
const stops = ISLANDS.map((island) => {
	const button = document.createElement("button");
	button.type = "button";
	button.textContent = island.name;
	button.addEventListener("click", () => choose(chosen === island ? null : island));
	$("#stops").append(button);

	return button;
});
function choose(island) {
	chosen = island;
	ISLANDS.forEach((i, k) => stops[k].setAttribute("aria-pressed", i === island));
	const card = $("#card");
	card.hidden = true;

	if (!island) {return;}
	void card.offsetWidth;
	card.innerHTML = `<h2>${island.name}</h2><p>${island.description}</p>`;
	card.hidden = false;
}

addEventListener("keydown", (e) => e.key === "Escape" && choose(null));

// ---- hands
let hold = null,
	last = null;
const under = (e) => {
	ray.setFromCamera(
		new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2),
		camera,
	);

	return ray.intersectObjects(bodies.map((b) => b.group))[0]?.object.userData.body;
};

canvas.addEventListener("pointerdown", (e) => {
	const p = onWater(e.clientX, e.clientY),
		body = under(e);
	canvas.setPointerCapture(e.pointerId);

	if (body)
		{hold = {
			body,
			dx: body.x - p.x,
			dz: body.z - p.z,
			x: p.x,
			z: p.z,
			moved: 0,
			sx: e.clientX,
			sy: e.clientY,
		};}
	else {
		press(p.x, p.z, 1.1, 1.1);

		if (chosen) {choose(null);}
	}
});
canvas.addEventListener("pointermove", (e) => {
	const p = onWater(e.clientX, e.clientY);

	if (hold) {
		Object.assign(hold, { x: p.x, z: p.z });
		hold.moved = Math.max(hold.moved, Math.hypot(e.clientX - hold.sx, e.clientY - hold.sy));
	} else {
		if (last) {press(p.x, p.z, 0.6, Math.min(0.35, Math.hypot(p.x - last.x, p.z - last.z) * 0.4));}
		canvas.style.cursor = under(e) ? "grab" : "";
	}

	last = p;
});
const letGo = () => {
	if (hold && hold.moved < 6 && hold.body.island)
		{choose(chosen === hold.body.island ? null : hold.body.island);}
	else if (hold && hold.moved < 6) {hold.body.vz -= 5;}
	hold = null;
};

canvas.addEventListener("pointerup", letGo);
canvas.addEventListener("pointercancel", () => (hold = null));

const tint = new THREE.Color("#12b6d4"),
	wantTint = new THREE.Color();
const TINTS = {
	maravelle: "#ff8a5c",
	soleya: "#19c3c0",
	montalba: "#1fae7a",
	"brisa-cay": "#2f7bf0",
	cocorane: "#e58a2e",
	"isla-perdida": "#4a4fd0",
};
let clock = 0;
loop((dt, time) => {
	clock += dt;
	const drift = still ? 0 : 1;

	for (const b of bodies) {
		const up = chosen && b.island === chosen;
		let [hx, hz] = b.home,
			pull = 1.1;

		if (chosen) {
			if (up) {[hx, hz, pull] = tall ? [0, -3.6, 5] : [edge.x * 0.42, 0.6, 5];}
			else {
				// Everyone else makes room.
				const out = tall ? 1.9 : 1.55;
				hx =
					b.letter === undefined
						? b.home[0] * out
						: tall
							? b.home[0] * 2.6
							: (b.letter - 1.5) * 9.5;
				hz = b.letter === undefined ? b.home[1] * (tall ? 1.9 : 1.75) : -14;
				pull = 2.4;
			}
		}

		if (hold?.body === b) {
			b.vx = (hold.x + hold.dx - b.x) * 9;
			b.vz = (hold.z + hold.dz - b.z) * 9;
		} else {
			b.vx +=
				((hx - b.x) * pull + Math.sin(time * 0.6 + b.r * 9 + (b.spot ?? b.letter)) * 0.22 * drift) *
				dt;
			b.vz +=
				((hz - b.z) * pull + Math.cos(time * 0.5 + b.r * 7 + (b.spot ?? b.letter)) * 0.22 * drift) *
				dt;
		}

		const drag = Math.exp(-(up ? 3 : 1.5) * dt);
		b.vx *= drag;
		b.vz *= drag;
		b.spin += (up ? 0.9 : (b.rest - b.turn) * 1.1) * dt;
		b.spin *= Math.exp(-1.3 * dt);
		b.size = ease(b.size, up ? (tall ? 1.75 : 2.05) : 1, 4, dt);
		b.x += b.vx * dt;
		b.z += b.vz * dt;
		b.turn += b.spin * dt;
	}

	for (let i = 0; i < bodies.length; i++)
		{for (let j = i + 1; j < bodies.length; j++) {
			const a = bodies[i],
				b = bodies[j];
			const dx = b.x - a.x,
				dz = b.z - a.z,
				d = Math.hypot(dx, dz) || 0.01,
				near = (a.r * a.size + b.r * b.size) * unit * 0.98 - d;
			if (near <= 0) continue;
			const nx = dx / d,
				nz = dz / d,
				share = b.mass / (a.mass + b.mass);
			a.x -= nx * near * share * 0.5;
			a.z -= nz * near * share * 0.5;
			b.x += nx * near * (1 - share) * 0.5;
			b.z += nz * near * (1 - share) * 0.5;
			const hit = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
			if (hit < 0) {
				const push = -hit * 1.45;
				a.vx -= nx * push * share;
				a.vz -= nz * push * share;
				b.vx += nx * push * (1 - share);
				b.vz += nz * push * (1 - share);
				const slip = (b.vx - a.vx) * -nz + (b.vz - a.vz) * nx;
				a.spin += slip * 0.12;
				b.spin += slip * 0.12;
				if (hit < -1) press((a.x + b.x) / 2, (a.z + b.z) / 2, 1, 0.4);
			}
		}}
	bodies.forEach((b, i) => {
		const speed = Math.hypot(b.vx, b.vz),
			size = unit * b.size;
		press(
			b.x,
			b.z,
			b.r * size * 1.05,
			Math.min(0.2, speed * 0.035) + (Math.random() < 0.02 * drift ? 0.05 : 0),
		);
		const bob = Math.sin(time * 1.4 + i * 1.7) * 0.05 * drift;
		b.group.position.set(b.x, bob, b.z);
		b.group.scale.setScalar(size);
		b.group.rotation.set(
			clamp(b.vz * 0.035, -0.3, 0.3) + Math.sin(time * 1.1 + i) * 0.025 * drift,
			b.turn,
			clamp(-b.vx * 0.035, -0.3, 0.3) + Math.cos(time * 0.9 + i * 2) * 0.025 * drift,
		);
		water.uniforms.shadow.value[i].set(b.x, b.z, 1, b.r * size);
	});

	while (clock > 1 / 60) {
		ripple();
		clock -= 1 / 60;
	}

	wantTint.set(chosen ? TINTS[chosen.slug] : "#12b6d4");
	tint.lerp(wantTint, 1 - Math.exp(-3 * dt));
	water.uniforms.tint.value.copy(tint);
	water.uniforms.time.value = still ? 3 : time;
	renderer.render(scene, camera);
});
