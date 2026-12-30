import {
	Color,
	Mesh,
	type Object3D,
	PlaneGeometry,
	ShaderMaterial,
	ShadowMaterial,
	Vector3,
	Vector4,
} from "three";
import { ISLANDS, type IslandSlug } from "@/lib/islands";
import type { Placed } from "../opening";
import { SHAPES } from "../terrain";
import { AT } from "../view";

const VERTEX = `
varying vec2 w;

void main() {
	vec4 p = modelMatrix * vec4(position, 1.);
	w = p.xz;
	gl_Position = projectionMatrix * viewMatrix * p;
}`;

const FRAGMENT = `
varying vec2 w;
uniform float time, haziness;
uniform vec3 deep, pale, foam, haze, eye;
uniform vec4 land[${ISLANDS.length}];
uniform vec3 reef;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

float noise(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	f = f * f * (3. - 2. * f);
	return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}

void main() {
	// The distance to the nearest shore: 1 on the beach.
	float d = 9.;
	for (int i = 0; i < ${ISLANDS.length}; i++) d = min(d, length((w - land[i].xy) / land[i].zw));
	float wobble = (noise(w * .9 + time * .15) - .5) * .3;
	d += wobble * .5;

	// Shallow water, then patches of swell.
	vec3 c = mix(pale, deep, smoothstep(1., 2.1, d));
	c = mix(c, mix(pale, deep, .45), step(d, 1.5) * .35);
	c = mix(c, pale, smoothstep(.68, .7, noise(w * vec2(.55, 1.5) + vec2(time * .25, 0.))) * .16);

	// Waves that come in, and foam on the beach.
	float ring = abs(fract(d * 3.4 - time * .12) - .5);
	c = mix(c, foam, smoothstep(.06, .03, ring) * step(d, 1.42) * step(.42, noise(w * 2. + 3.)) * .8);
	c = mix(c, foam, smoothstep(1.07, 1.03, d));

	// The reef around Isla Perdida, with its lagoon.
	float r = length((w - reef.xy) * vec2(1., 1.12)) / reef.z + wobble * .8;
	c = mix(c, mix(pale, foam, .35 + .5 * step(.55, noise(w * 5.))), smoothstep(.22, .12, abs(r - 3.)));
	c = mix(c, pale, step(r, 2.9) * step(1.12, d) * .75);

	c = mix(c, haze, smoothstep(45. * haziness, 105. * haziness, distance(eye, vec3(w.x, 0., w.y))));
	gl_FragColor = vec4(c, 1.);
	#include <colorspace_fragment>
}`;

/** The sea, with a sheet over it that only shows shadows. */
export function addSea(scene: Object3D) {
	const uniforms = {
		time: { value: 0 },
		/** How far the haze starts: 1 for the wide view. */
		haziness: { value: 1 },
		deep: { value: new Color() },
		pale: { value: new Color() },
		foam: { value: new Color() },
		haze: { value: new Color() },
		eye: { value: new Vector3() },
		land: {
			value: ISLANDS.map(
				({ slug }) => new Vector4(AT[slug].x, AT[slug].z, SHAPES[slug].rx, SHAPES[slug].rz),
			),
		},
		reef: { value: new Vector3(AT["isla-perdida"].x, AT["isla-perdida"].z, 1) },
	};
	const water = new ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT });
	scene.add(new Mesh(new PlaneGeometry(400, 400).rotateX(-Math.PI / 2), water));

	const shadows = new Mesh(
		new PlaneGeometry(90, 90).rotateX(-Math.PI / 2),
		new ShadowMaterial({ opacity: 0.16, color: "#06304a" }),
	);
	shadows.position.y = 0.015;
	shadows.receiveShadow = true;
	scene.add(shadows);

	const order = new Map<IslandSlug, number>(ISLANDS.map(({ slug }, i) => [slug, i]));

	return {
		...uniforms,
		/** The shallow water and the reef follow their Island. */
		place(slug: IslandSlug, { x, z, size }: Placed) {
			const { rx, rz } = SHAPES[slug];
			uniforms.land.value[order.get(slug) ?? 0]?.set(x, z, rx * size, rz * size);

			if (slug === "isla-perdida") {
				uniforms.reef.value.set(x, z, size);
			}
		},
	};
}
