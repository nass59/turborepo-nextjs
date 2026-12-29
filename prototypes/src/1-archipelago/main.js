import "./main.css";
import * as THREE from "three";
import {
	$,
	clamp,
	directFrom,
	ease,
	ISLANDS,
	loop,
	minutes,
	mix,
	PLACE,
	still,
} from "../shared/shared.js";

const KM = 0.13;
const at = Object.fromEntries(
	Object.entries(PLACE).map(([slug, [x, z]]) => [slug, new THREE.Vector2(x * KM, z * KM)]),
);

// ---- small tools
let seed = 7;
const rand = () => {
	seed = (seed * 16807) % 2147483647;

	return seed / 2147483647;
};

const hash = (x, y) => {
	const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;

	return s - Math.floor(s);
};

function noise(x, y) {
	const xi = Math.floor(x),
		yi = Math.floor(y);
	const u = (x - xi) ** 2 * (3 - 2 * (x - xi)),
		v = (y - yi) ** 2 * (3 - 2 * (y - yi));

	return mix(
		mix(hash(xi, yi), hash(xi + 1, yi), u),
		mix(hash(xi, yi + 1), hash(xi + 1, yi + 1), u),
		v,
	);
}

const hump = (x, z, cx, cz, w) => Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (w * w));

// ---- the six islands: size, and height above the beach
const SHAPES = {
	maravelle: {
		rx: 3.5,
		rz: 2.7,
		top: (x, z) => 1.5 * hump(x, z, -0.5, -0.5, 1.7) + 0.5 * hump(x, z, 1.6, -0.3, 1),
	},
	soleya: { rx: 4, rz: 1.25, top: () => 0.06 },
	montalba: {
		rx: 3,
		rz: 2.9,
		top: (x, z) => {
			const r = Math.hypot(x, z);

			return r < 0.55 ? 2.7 - (0.55 - r) * 1.7 : 2.7 * Math.exp(-(r - 0.55) * 1.15) - 0.15;
		},
	},
	"brisa-cay": { rx: 1.5, rz: 1.2, top: (x, z) => 0.4 * hump(x, z, 0.1, -0.2, 0.7) },
	cocorane: {
		rx: 3.2,
		rz: 2.4,
		top: (x, z) =>
			1.5 * hump(x, z, -1.2, -0.5, 1) +
			1.8 * hump(x, z, 0.7, -0.7, 1) +
			0.8 * hump(x, z, 0.1, 0.8, 0.8),
	},
	"isla-perdida": { rx: 1.5, rz: 1.3, top: (x, z) => 0.8 * hump(x, z, 0, 0, 0.7) },
};
const shore = (shape, x, z) =>
	Math.hypot(x / shape.rx, z / shape.rz) +
	(noise(x * 0.9 + shape.rx * 9, z * 0.9 + 40) - 0.5) * 0.34;
function height(shape, x, z) {
	const d = shore(shape, x, z);

	if (d > 1) {return -0.12 - (d - 1) * 1.4;}
	const inland = clamp((0.86 - d) / 0.3);

	return 0.13 * clamp((1 - d) * 9) + inland * (shape.top(x, z) + noise(x * 2.4, z * 2.4) * 0.12);
}

/** Montalba's waterfall, down the side that faces the camera. */
const falls = (slug, x, z) =>
	slug === "montalba" && z > 0.4 && Math.abs(x - 0.25 - Math.sin(z * 2.2) * 0.12) < 0.13 + z * 0.03;

// ---- scene
const canvas = $("canvas");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.shadowMap.enabled = true;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog("#fff", 45, 105);
const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 220);
const hemi = new THREE.HemisphereLight("#fff", "#fff", 1.6);
const sun = new THREE.DirectionalLight("#fff", 3);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 100 });
sun.shadow.normalBias = 0.04;
scene.add(hemi, sun, sun.target);

const matte = (color, more) => new THREE.MeshLambertMaterial({ color, flatShading: true, ...more });
function solid(geometry, material, parent = scene) {
	const mesh = new THREE.Mesh(geometry, material);
	mesh.castShadow = mesh.receiveShadow = true;
	parent.add(mesh);

	return mesh;
}

/** Many copies of one shape: [x, y, z, size, turn, colour]. */
function many(geometry, material, list) {
	const mesh = new THREE.InstancedMesh(geometry, material, list.length);
	const o = new THREE.Object3D();
	list.forEach(([x, y, z, size, turn, color], i) => {
		o.position.set(x, y, z);
		o.rotation.y = turn;
		Array.isArray(size) ? o.scale.set(...size) : o.scale.setScalar(size);
		o.updateMatrix();
		mesh.setMatrixAt(i, o.matrix);

		if (color) {mesh.setColorAt(i, new THREE.Color(color));}
	});
	mesh.castShadow = mesh.receiveShadow = true;
	mesh.frustumCulled = false;
	scene.add(mesh);

	return mesh;
}

const trunks = [],
	palms = [],
	bushes = [],
	walls = [],
	roofs = [],
	lights = [];
const PAINT = ["#ff8a73", "#ffd166", "#7ed8c3", "#fff3dc", "#f7a1c4", "#8fc7f2"];
const ROOF = ["#d9523c", "#c9462f", "#e76f51"];

for (const [slug, shape] of Object.entries(SHAPES)) {
	const { x: ox, y: oz } = at[slug];
	const wide = shape.rx * 1.35,
		deep = shape.rz * 1.35;
	const grid = new THREE.PlaneGeometry(wide * 2, deep * 2, 44, 44).rotateX(-Math.PI / 2);
	const p = grid.attributes.position;

	for (let i = 0; i < p.count; i++) {
		const x = p.getX(i) + (hash(i, 1) - 0.5) * 0.08,
			z = p.getZ(i) + (hash(i, 2) - 0.5) * 0.08;
		p.setXYZ(i, x, height(shape, x, z), z);
	}

	const land = grid.toNonIndexed();
	const q = land.attributes.position;
	const colours = new Float32Array(q.count * 3);
	const c = new THREE.Color();

	for (let i = 0; i < q.count; i += 3) {
		const y = (q.getY(i) + q.getY(i + 1) + q.getY(i + 2)) / 3;
		const r = Math.hypot(q.getX(i), q.getZ(i));

		if (slug === "montalba" && r < 0.5) {c.set(r < 0.3 ? "#ff7043" : "#7a5544");}
		else if (falls(slug, q.getX(i), q.getZ(i)) && y > 0.2) {c.set("#e4fbff");}
		else if (y < 0.17) {c.set("#ffe3a6");}
		else if (slug === "montalba" && y > 2.2) {c.set("#8c6a52");}
		else
			{c.set("#58b368")
				.lerp(new THREE.Color("#2e8b57"), clamp(y / 1.6))
				.offsetHSL(0, 0, (hash(i, 5) - 0.5) * 0.05);}
		for (let k = 0; k < 3; k++) {c.toArray(colours, (i + k) * 3);}
	}

	land.setAttribute("color", new THREE.BufferAttribute(colours, 3));
	land.computeVertexNormals();
	solid(land, matte("#fff", { vertexColors: true })).position.set(ox, 0, oz);

	const place = (tries, ok, put) => {
		for (let i = 0; i < tries; i++) {
			const x = (rand() * 2 - 1) * shape.rx,
				z = (rand() * 2 - 1) * shape.rz;
			const y = height(shape, x, z);

			if (y > 0.08 && ok(x, z, y)) {put(x, z, y);}
		}
	};

	const palm = (x, z, y) => {
		const s = 0.75 + rand() * 0.5;
		trunks.push([ox + x, y, oz + z, s, rand() * 6]);
		palms.push([ox + x, y + 0.62 * s, oz + z, s, rand() * 6]);
	};

	const town = [];
	const house = (x, z, y, tall = 0.3 + rand() * 0.3) => {
		if (town.some((h) => Math.hypot(h[0] - x, h[1] - z) < 0.33)) {return;}
		town.push([x, z]);
		const turn = Math.round(rand() * 3) * 0.4;
		walls.push([
			ox + x,
			y + tall / 2 - 0.08,
			oz + z,
			[0.26, tall, 0.26],
			turn,
			PAINT[Math.floor(rand() * 6)],
		]);
		roofs.push([ox + x, y + tall, oz + z, 1, turn + Math.PI / 4, ROOF[Math.floor(rand() * 3)]]);
		lights.push(
			[ox + x, y + tall * 0.55 - 0.05, oz + z, [0.275, 0.07, 0.1], turn],
			[ox + x, y + tall * 0.55 - 0.05, oz + z, [0.1, 0.07, 0.275], turn],
		);
	};

	const far = (x, z) => town.every((h) => Math.hypot(h[0] - x, h[1] - z) > 0.3);

	if (slug === "maravelle") {place(900, (x, z, y) => z > -0.7 && y > 0.16, house);}
	if (slug === "soleya")
		{place(
			26,
			(x, z) => Math.abs(z) < 0.5,
			(x, z, y) => house(x, z, y, 0.22),
		);}
	if (slug === "montalba")
		{place(
			120,
			(x, z, y) => z > 1.2 && y < 0.7 && y > 0.14,
			(x, z, y) => town.length < 9 && house(x, z, y, 0.24),
		);}
	if (slug === "cocorane")
		{place(
			120,
			(x, z, y) => z > 0.9 && y < 0.8,
			(x, z, y) => town.length < 12 && house(x, z, y, 0.26),
		);}
	if (slug === "brisa-cay")
		{place(
			60,
			(x, z) => x < -0.1 && z > 0,
			(x, z, y) => town.length < 6 && house(x, z, y, 0.22),
		);}
	place(slug === "soleya" ? 42 : 70, (x, z, y) => y < 0.4 && far(x, z), palm);

	if (!["soleya", "brisa-cay"].includes(slug))
		{place(
			slug === "montalba" ? 420 : 170,
			(x, z, y) =>
				y > 0.45 &&
				y < 2.1 &&
				far(x, z) &&
				!falls(slug, x, z) &&
				!falls(slug, x - 0.2, z) &&
				!falls(slug, x + 0.2, z),
			(x, z, y) =>
				bushes.push([
					ox + x,
					y + 0.05,
					oz + z,
					0.13 + rand() * 0.13,
					rand() * 6,
					["#3f9d5a", "#2f8650", "#6cc069"][Math.floor(rand() * 3)],
				]),
		);}
}

const leaves = new THREE.BufferGeometry();
{
	const v = [];

	for (let i = 0; i < 7; i++) {
		const a = (i / 7) * Math.PI * 2,
			l = a - 0.32,
			r = a + 0.32;
		const tip = [Math.cos(a) * 0.46, -0.16, Math.sin(a) * 0.46];
		const left = [Math.cos(l) * 0.22, 0.05, Math.sin(l) * 0.22],
			right = [Math.cos(r) * 0.22, 0.05, Math.sin(r) * 0.22];
		v.push(0, 0.06, 0, ...right, ...tip, 0, 0.06, 0, ...tip, ...left);
	}

	leaves.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
	leaves.computeVertexNormals();
}

many(
	new THREE.CylinderGeometry(0.022, 0.04, 0.66, 5).translate(0, 0.32, 0),
	matte("#b07c4f"),
	trunks,
);
many(leaves, matte("#39a85b", { side: THREE.DoubleSide }), palms);
many(new THREE.IcosahedronGeometry(1, 0), matte("#fff"), bushes);
many(new THREE.BoxGeometry(1, 1, 1), matte("#fff"), walls);
many(new THREE.ConeGeometry(0.25, 0.17, 4), matte("#fff"), roofs);
const windows = new THREE.MeshBasicMaterial({ color: "#fff" });
many(new THREE.BoxGeometry(1, 1, 1), windows, lights).castShadow = false;

// Brisa Cay's lighthouse
const tower = new THREE.Group();
tower.position.set(at["brisa-cay"].x + 0.25, 0.4, at["brisa-cay"].y - 0.25);
scene.add(tower);

for (let i = 0; i < 5; i++)
	{solid(
		new THREE.CylinderGeometry(0.2 - i * 0.02, 0.22 - i * 0.02, 0.3, 12),
		matte(i % 2 ? "#e4513a" : "#fff8e7"),
		tower,
	).position.y = i * 0.3 + 0.1;}
solid(new THREE.ConeGeometry(0.19, 0.2, 12), matte("#e4513a"), tower).position.y = 1.85;
const lampMaterial = new THREE.MeshBasicMaterial({ color: "#ffe28a" });
tower.add(
	new THREE.Mesh(
		new THREE.CylinderGeometry(0.11, 0.11, 0.22, 10).translate(0, 1.66, 0),
		lampMaterial,
	),
);
const beamMaterial = new THREE.MeshBasicMaterial({
	color: "#ffe9a8",
	transparent: true,
	opacity: 0,
	depthWrite: false,
	side: THREE.DoubleSide,
	vertexColors: true,
	blending: THREE.AdditiveBlending,
});
const beam = new THREE.Mesh(
	new THREE.ConeGeometry(0.9, 7, 20, 1, true).translate(0, -3.5, 0).rotateZ(Math.PI / 2),
	beamMaterial,
);
{
	// Bright at the lamp, nothing at the far end.
	const p = beam.geometry.attributes.position,
		c = [];

	for (let i = 0; i < p.count; i++) {
		const near = 1 - Math.min(1, Math.abs(p.getX(i)) / 7);
		c.push(near, near, near);
	}

	beam.geometry.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
}

beam.position.y = 1.66;
tower.add(beam);

// ---- sea
const list = ISLANDS.map((i) => i.slug);
const sea = new THREE.ShaderMaterial({
	fog: false,
	uniforms: {
		time: { value: 0 },
		far: { value: 1 },
		deep: { value: new THREE.Color() },
		pale: { value: new THREE.Color() },
		foam: { value: new THREE.Color() },
		haze: { value: new THREE.Color() },
		land: {
			value: list.map((s) => new THREE.Vector4(at[s].x, at[s].y, SHAPES[s].rx, SHAPES[s].rz)),
		},
		reef: { value: at["isla-perdida"] },
		eye: { value: camera.position },
	},
	vertexShader: `varying vec2 w; void main(){ vec4 p = modelMatrix*vec4(position,1.); w=p.xz; gl_Position=projectionMatrix*viewMatrix*p; }`,
	fragmentShader: `
	varying vec2 w; uniform float time; uniform vec3 deep,pale,foam,haze,eye; uniform vec4 land[6]; uniform vec2 reef; uniform float far;
	float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
	float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
	void main(){
		float d=9.;
		for(int i=0;i<6;i++){ vec2 p=(w-land[i].xy)/land[i].zw; d=min(d,length(p)*1.-0.) ; }
		float wob=(n(w*.9+time*.15)-.5)*.3; d+=wob*.5;
		vec3 c=mix(pale,deep,smoothstep(1.,2.1,d));
		c=mix(c,mix(pale,deep,.45),step(d,1.5)*.35);
		float swell=n(w*vec2(.55,1.5)+vec2(time*.25,0.)); 
		c=mix(c,pale,smoothstep(.68,.7,swell)*.16);
		float ring=abs(fract(d*3.4-time*.12)-.5);
		c=mix(c,foam,smoothstep(.06,.03,ring)*step(d,1.42)*step(.42,n(w*2.+3.))*.8);
		c=mix(c,foam,smoothstep(1.07,1.03,d));
		float r=length((w-reef)*vec2(1.,1.12))+wob*.8;
		float coral=smoothstep(.22,.12,abs(r-3.));
		c=mix(c,mix(pale,foam,.35+.5*step(.55,n(w*5.))),coral);
		c=mix(c,pale,step(r,2.9)*step(1.12,d)*.75);
		c=mix(c,haze,smoothstep(45.*far,105.*far,distance(eye,vec3(w.x,0.,w.y))));
		gl_FragColor=vec4(c,1.);
		#include <colorspace_fragment>
	}`,
});
scene.add(new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), sea));
const shade = new THREE.Mesh(
	new THREE.PlaneGeometry(90, 90).rotateX(-Math.PI / 2),
	new THREE.ShadowMaterial({ opacity: 0.16, color: "#06304a" }),
);
shade.position.y = 0.015;
shade.receiveShadow = true;
scene.add(shade);

// ---- clouds and boats
const clouds = Array.from({ length: 9 }, () => {
	const cloud = new THREE.Group();

	for (let k = 0; k < 5; k++) {
		const puff = solid(new THREE.IcosahedronGeometry(0.5 + rand() * 0.45, 1), matte("#fff"), cloud);
		puff.position.set((k - 2) * 0.62, rand() * 0.25, rand() * 0.6);
		puff.scale.y = 0.62;
	}

	cloud.position.set(rand() * 56 - 28, 5.2 + rand() * 1.4, rand() * 40 - 22);
	scene.add(cloud);

	return cloud;
});
const boats = Array.from({ length: 7 }, (_, i) => {
	const boat = new THREE.Group();
	solid(new THREE.BoxGeometry(0.5, 0.12, 0.2), matte("#e4513a"), boat);
	const sail = new THREE.BufferGeometry();
	sail.setAttribute(
		"position",
		new THREE.Float32BufferAttribute([0, 0.08, 0, 0, 0.85, 0, 0.36, 0.1, 0.06], 3),
	);
	sail.computeVertexNormals();
	solid(sail, matte("#fff8e7", { side: THREE.DoubleSide }), boat);
	scene.add(boat);
	const near = at[list[i % 6]];

	return {
		boat,
		x: near.x,
		z: near.y,
		r: 4.6 + rand() * 1.6,
		a: rand() * 6,
		v: 0.03 + rand() * 0.03,
	};
});

// ---- the plane, nose towards +z
const plane = new THREE.Group();
const body = new THREE.Group();
plane.add(body);
scene.add(plane);
const white = matte("#fff8e7"),
	red = matte("#e4513a"),
	yellow = matte("#ffc93c"),
	dark = matte("#24505a");
{
	const part = (g, m, x, y, z) => {
		const mesh = solid(g, m, body);
		mesh.position.set(x, y, z);

		return mesh;
	};

	const hull = new THREE.LatheGeometry(
		[
			[0, -1.25],
			[0.07, -1.2],
			[0.17, -0.7],
			[0.23, -0.2],
			[0.23, 0.55],
			[0.17, 0.82],
			[0, 0.98],
		].map(([r, y]) => new THREE.Vector2(r, y)),
		12,
	).rotateX(Math.PI / 2);
	part(hull, white, 0, 0, 0);
	part(new THREE.CylinderGeometry(0.236, 0.236, 0.16, 12).rotateX(Math.PI / 2), red, 0, 0, -0.28);
	part(new THREE.BoxGeometry(2.9, 0.05, 0.36), yellow, 0, 0.24, 0.12);
	part(new THREE.BoxGeometry(0.05, 0.52, 0.34), red, 0, 0.32, -1.03);
	part(new THREE.BoxGeometry(0.98, 0.045, 0.24), yellow, 0, 0.56, -1.06);
	part(new THREE.BoxGeometry(0.3, 0.1, 0.14), dark, 0, 0.13, 0.7);

	for (const s of [-1, 1]) {
		part(
			new THREE.CapsuleGeometry(0.09, 0.42, 4, 8).rotateX(Math.PI / 2),
			white,
			s * 0.62,
			0.17,
			0.24,
		);

		for (let k = 0; k < 5; k++)
			{part(new THREE.BoxGeometry(0.02, 0.08, 0.08), dark, s * 0.226, 0.05, 0.42 - k * 0.2);}
	}
}

const props = [-1, 1].map((s) => {
	const prop = new THREE.Group();

	for (let k = 0; k < 2; k++)
		{prop.add(
			new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.62, 0.02).rotateZ((k * Math.PI) / 2), dark),
		);}
	prop.position.set(s * 0.62, 0.17, 0.58);
	body.add(prop);

	return prop;
});
const trail = Array.from({ length: 26 }, () => {
	const dot = new THREE.Mesh(
		new THREE.SphereGeometry(0.05, 6, 6),
		new THREE.MeshBasicMaterial({ color: "#fff8e7", transparent: true, opacity: 0.8 }),
	);
	scene.add(dot);
	dot.position.y = -5;

	return dot;
});

// ---- time of day
const HOURS = [
	{
		sky: "#ffd9bd",
		deep: "#4db5bd",
		pale: "#a9e6d2",
		foam: "#fff7ea",
		sun: "#ffc79a",
		power: 2.4,
		hemi: 1.5,
		ground: "#c99a8a",
		at: [-26, 14, 10],
		lit: 0.25,
	},
	{
		sky: "#9fe3ee",
		deep: "#1fa3ba",
		pale: "#86e4d3",
		foam: "#ffffff",
		sun: "#fff1d0",
		power: 2.7,
		hemi: 1.75,
		ground: "#8fc7bd",
		at: [-12, 30, 14],
		lit: 0,
	},
	{
		sky: "#ff9d6e",
		deep: "#c25a69",
		pale: "#ffab84",
		foam: "#ffe6c4",
		sun: "#ff9a5a",
		power: 3,
		hemi: 1.25,
		ground: "#a85a78",
		at: [28, 10, 4],
		lit: 0.7,
	},
	{
		sky: "#101d4d",
		deep: "#142a66",
		pale: "#285a94",
		foam: "#8fd0e8",
		sun: "#8ea8ff",
		power: 0.9,
		hemi: 0.75,
		ground: "#2b2f6b",
		at: [14, 26, -10],
		lit: 1,
	},
].map((h) => ({ ...h, at: new THREE.Vector3(...h.at) }));
const between = (key, a, b, t, out) => out.set(a[key]).lerp(new THREE.Color(b[key]), t);
const sunAt = new THREE.Vector3();
scene.background = new THREE.Color();
let hour = 1;
function light(value) {
	const i = Math.min(2, Math.floor(value)),
		t = value - i,
		a = HOURS[i],
		b = HOURS[i + 1];
	between("sky", a, b, t, scene.background);
	scene.fog.color.copy(scene.background);
	sea.uniforms.haze.value.copy(scene.background);

	for (const key of ["deep", "pale", "foam"]) {between(key, a, b, t, sea.uniforms[key].value);}
	between("sun", a, b, t, sun.color);
	between("sky", a, b, t, hemi.color);
	hemi.color.lerp(new THREE.Color("#fff"), 0.5);
	between("ground", a, b, t, hemi.groundColor);
	sun.intensity = mix(a.power, b.power, t);
	hemi.intensity = mix(a.hemi, b.hemi, t);
	sunAt.lerpVectors(a.at, b.at, t);
	const lit = mix(a.lit, b.lit, t);
	windows.color.set("#2b5f6b").lerp(new THREE.Color("#ffdb70"), lit);
	beamMaterial.opacity = clamp(lit - 0.4) * 0.4;
	document.body.classList.toggle("dark", value > 2.45);
}

$("#time").addEventListener("input", (e) => (hour = Number(e.target.value)));

// ---- flying
const fly = { x: 3, z: 4, heading: 2.2, turn: 0, goal: null, chosen: null, away: false };
const held = new Set();
const labels = ISLANDS.map((island) => {
	const button = document.createElement("button");
	button.type = "button";
	button.textContent = island.name;
	button.addEventListener("click", () => choose(island));
	$("#labels").append(button);

	return {
		button,
		island,
		point: new THREE.Vector3(
			at[island.slug].x,
			{ montalba: 3.3, "brisa-cay": 2.9, cocorane: 2.6, maravelle: 2.7 }[island.slug] ?? 1.6,
			at[island.slug].y,
		),
	};
});
function choose(island) {
	fly.goal = at[island.slug];
	fly.chosen = island;
	fly.away = true;
	document.body.classList.add("away");

	for (const l of labels) {l.button.setAttribute("aria-pressed", l.island === island);}
	const card = $("#card");
	card.hidden = true;
	void card.offsetWidth;
	card.hidden = false;
	card.innerHTML = `<h2>${island.name}</h2><p>${island.description}</p><ul>${island.highlights.map((h) => `<li>${h}</li>`).join("")}</ul><p class="fly">${directFrom(
		island.slug,
	)
		.map((o) => `${o.name} ${minutes(island.slug, o.slug)} min`)
		.join(", ")}</p>`;
}

function whole() {
	fly.away = false;
	fly.chosen = fly.goal = null;
	document.body.classList.remove("away");
	$("#card").hidden = true;

	for (const l of labels) {l.button.setAttribute("aria-pressed", false);}
}

$("#map").addEventListener("click", whole);
addEventListener("keydown", (e) => {
	if (e.key === "Escape") {whole();}
	if (!["ArrowLeft", "ArrowRight"].includes(e.key) || e.target.matches("input")) {return;}
	held.add(e.key);
	fly.goal = null;
	fly.away = true;
	document.body.classList.add("away");
	$("#card").hidden = true;
});
addEventListener("keyup", (e) => held.delete(e.key));
const ray = new THREE.Raycaster();
canvas.addEventListener("click", (e) => {
	ray.setFromCamera(
		new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2),
		camera,
	);
	const hit = ray.ray.intersectPlane(
		new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
		new THREE.Vector3(),
	);

	if (hit) {fly.goal = new THREE.Vector2(clamp(hit.x, -22, 22), clamp(hit.z, -24, 20));}
});

const look = new THREE.Vector3(0, 0, 0),
	eye = new THREE.Vector3(0, 40, 40),
	wantEye = new THREE.Vector3(),
	wantLook = new THREE.Vector3();
function resize() {
	renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
	renderer.setSize(innerWidth, innerHeight, false);
	camera.aspect = innerWidth / innerHeight;
	camera.fov = camera.aspect < 1 ? 46 : 32;
	camera.updateProjectionMatrix();
	const haze = camera.aspect < 1 ? 2.6 : 1.1;
	Object.assign(scene.fog, { near: 45 * haze, far: 105 * haze });
	sea.uniforms.far.value = haze;
}

addEventListener("resize", resize);
resize();

let shownHour = 1,
	drop = 0,
	first = true;
const turnTo = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));
loop((dt, time) => {
	shownHour = ease(shownHour, hour, 5, dt);
	light(shownHour);
	sea.uniforms.time.value = still ? 0 : time;

	// Head for the goal, then circle it.
	let want = Math.sin(time * 0.3) * 0.25;
	const goal = fly.goal ?? (fly.away ? null : new THREE.Vector2(0, -1));

	if (held.size) {want = held.has("ArrowLeft") ? 1.3 : -1.3;}
	else if (goal) {
		const dx = goal.x - fly.x,
			dz = goal.y - fly.z,
			far = Math.hypot(dx, dz);
		const circle = fly.chosen ? 4.6 : fly.goal ? 2.5 : 7;
		const aim =
			Math.atan2(dx, dz) +
			(far < circle * 1.6 ? (Math.PI / 2) * clamp((circle * 1.6 - far) / (circle * 0.6)) : 0);
		want = clamp(turnTo(aim - fly.heading) * 2, -1.3, 1.3);
	} else if (Math.hypot(fly.x, fly.z) > 27)
		{want = clamp(turnTo(Math.atan2(-fly.x, -fly.z) - fly.heading) * 2, -1, 1);}
	fly.turn = ease(fly.turn, want, 3, dt);
	fly.heading += fly.turn * dt;
	const speed = still ? 1.2 : 3.2;
	fly.x += Math.sin(fly.heading) * speed * dt;
	fly.z += Math.cos(fly.heading) * speed * dt;
	plane.position.set(fly.x, 3.9 + Math.sin(time * 1.3) * 0.08, fly.z);
	plane.rotation.y = fly.heading;
	plane.scale.setScalar(ease(plane.scale.x, fly.away ? 0.8 : 1.25, 3, dt));
	body.rotation.z = -fly.turn * 0.55;

	for (const p of props) {p.rotation.z += dt * 26;}
	drop += dt;

	if (drop > 0.22) {
		drop = 0;
		const dot = trail.pop();
		dot.position.copy(plane.position);
		trail.unshift(dot);
	}

	trail.forEach((dot, i) => (dot.material.opacity = 0.75 * (1 - i / trail.length)));

	for (const cloud of clouds) {
		cloud.position.x += dt * 0.25;

		if (cloud.position.x > 32) {cloud.position.x = -32;}
		// Nothing hides the island you came to see, or the plane you steer.
		const open =
			(fly.chosen &&
				Math.hypot(
					cloud.position.x - at[fly.chosen.slug].x,
					cloud.position.z - at[fly.chosen.slug].y - 2,
				) < 8) ||
			(fly.away && Math.hypot(cloud.position.x - fly.x, cloud.position.z - fly.z) < 10);
		cloud.scale.setScalar(ease(cloud.scale.x, open ? 0.001 : 1, 2.5, dt));
	}

	for (const b of boats) {
		b.a += b.v * dt;
		b.boat.position.set(
			b.x + Math.cos(b.a) * b.r,
			0.05 + Math.sin(time * 2 + b.r) * 0.02,
			b.z + Math.sin(b.a) * b.r,
		);
		b.boat.rotation.set(Math.sin(time + b.r) * 0.06, -b.a - Math.PI / 2, 0);
	}

	beam.rotation.y = time * 0.7;

	const tall = innerHeight > innerWidth;

	if (fly.away) {
		const c =
			fly.chosen && Math.hypot(at[fly.chosen.slug].x - fly.x, at[fly.chosen.slug].y - fly.z) < 9
				? at[fly.chosen.slug]
				: null;

		if (c) {
			// Arrived: watch the island, with the plane circling it.
			const a = time * 0.06;
			wantLook.set(c.x - (tall ? 0 : 2.6), tall ? -1.4 : 0.6, c.y);
			wantEye.set(
				c.x - (tall ? 0 : 2.6) + Math.sin(a) * 14,
				tall ? 15 : 10.5,
				c.y + Math.cos(a) * 14 + (tall ? 6 : 1),
			);
		} else {
			wantLook.set(fly.x + Math.sin(fly.heading) * 4, 2.4, fly.z + Math.cos(fly.heading) * 4);
			wantEye.set(fly.x - Math.sin(fly.heading) * 9, 7.6, fly.z - Math.cos(fly.heading) * 9);
		}
	} else {
		wantLook.set(tall ? -0.6 : -1.2, 0, tall ? -5 : -3.4);
		wantEye.set(tall ? -0.6 : -1.2, tall ? 82 : 36, tall ? 46 : 34);
	}

	if (first) {
		eye.copy(wantEye);
		look.copy(wantLook);
		first = false;
	}

	eye.lerp(wantEye, 1 - Math.exp(-1.7 * dt));
	look.lerp(wantLook, 1 - Math.exp(-1.7 * dt));
	camera.position.copy(eye);
	camera.lookAt(look);
	sun.target.position.set(fly.away ? look.x : 0, 0, fly.away ? look.z : -2);
	sun.position.copy(sun.target.position).add(sunAt);
	renderer.render(scene, camera);

	const p = new THREE.Vector3();

	for (const { button, point } of labels) {
		p.copy(point).project(camera);
		const hide =
			p.z > 1 ||
			Math.abs(p.x) > 1.05 ||
			Math.abs(p.y) > 1.05 ||
			(fly.away && camera.position.distanceTo(point) > 40);
		button.style.visibility = hide ? "hidden" : "visible";
		button.style.transform = `translate(${((p.x + 1) / 2) * innerWidth}px, ${((1 - p.y) / 2) * innerHeight}px) translate(-50%, -100%)`;
	}
});
