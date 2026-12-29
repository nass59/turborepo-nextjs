import {
	Color,
	DataTexture,
	DataUtils,
	HalfFloatType,
	LinearFilter,
	Mesh,
	type Object3D,
	PlaneGeometry,
	RedFormat,
	ShaderMaterial,
	Vector3,
	Vector4,
} from "three";
import type { Floating } from "../floating";
import { CELLS, createRipples, SPAN } from "../ripples";

const VERTEX = `
varying vec3 w;

void main() {
	w = (modelMatrix * vec4(position, 1.)).xyz;
	gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
}`;

const fragment = (floats: number) => `
varying vec3 w;
uniform sampler2D heights;
uniform float time, light;
uniform vec3 eye, sea, pale, sun;
uniform vec4 shadows[${floats}];

// The net of light that the sun draws on the bottom.
float caustic(vec2 p) {
	vec2 i = p;
	float c = 1.;
	for (int n = 0; n < 4; n++) {
		float t = time * .55 * (1. - 3.5 / float(n + 1));
		i = p + vec2(cos(t - i.x) + sin(t + i.y), sin(t - i.y) + cos(t + i.x));
		c += 1. / length(vec2(p.x / (sin(i.x + t) / .005), p.y / (cos(i.y + t) / .005)));
	}
	return pow(abs(1.17 - pow(c / 4., 1.4)), 8.);
}

float height(vec2 p) { return texture2D(heights, p / ${SPAN}. + .5).r; }

void main() {
	// Which way the surface leans: the waves, then a small swell that never stops.
	vec2 e = vec2(${SPAN}. / ${CELLS}., 0.);
	vec2 lean = vec2(height(w.xz - e.xy) - height(w.xz + e.xy), height(w.xz - e.yx) - height(w.xz + e.yx));
	lean += vec2(sin(w.x * 1.7 + w.z * .8 + time * 1.1), cos(w.z * 1.9 - w.x * .6 + time * .9)) * .035;
	lean += vec2(sin(w.z * 4.1 + time * 1.7), sin(w.x * 3.7 - time * 1.5)) * .014;
	vec3 n = normalize(vec3(lean.x * 1.6, 1., lean.y * 1.6));
	vec3 v = normalize(eye - w);

	// The tiles on the bottom, seen through the surface.
	vec3 r = refract(-v, n, .75);
	vec2 floor2 = w.xz + r.xz / max(-r.y, .2) * 2.2;
	vec2 tile = abs(fract(floor2 * .95) - .5);
	float isDark = step(.5, fract((floor(floor2.x * .95) + floor(floor2.y * .95)) * .5));
	vec3 c = mix(sea, pale, isDark * .1);
	c = mix(c, pale, smoothstep(.455, .475, max(tile.x, tile.y)) * .3);
	c += pale * min(caustic(mod(floor2 * .62, 6.2831) - 250.), 1.6) * .3 * light;

	float shade = 0.;
	for (int i = 0; i < ${floats}; i++) {
		vec2 away = floor2 - shadows[i].xy - vec2(.8, -.2);
		shade = max(shade, smoothstep(shadows[i].w * 1.25, shadows[i].w * .45, length(away)));
	}
	c *= 1. - shade * .36;

	vec3 h = normalize(v + normalize(sun));
	c += pow(max(dot(n, h), 0.), 420.) * 1.3 * light;
	c += smoothstep(.02, .2, length(lean)) * .07 * light;
	c = mix(c, pale, pow(1. - max(dot(n, v), 0.), 4.) * .5);
	gl_FragColor = vec4(c, 1.);
	#include <colorspace_fragment>
}`;

/** The map's sea by day and by night (its hours are in archipelago/scene/daylight.ts). */
const SEA = { day: new Color("#1fa3ba"), night: new Color("#142a66") };
const PALE = { day: new Color("#86e4d3"), night: new Color("#285a94") };

const STEP = 1 / 60;
/** Wider than the ripples, which end in calm water, so a very wide window has no edge. */
const WIDTH = SPAN * 4;

/** The pool's water. It shows the ripples, and the shadow of each float on the bottom. */
export function addWater(scene: Object3D, floats: number, sun: Vector3) {
	const ripples = createRipples();
	// Half floats: many phones can't smooth between whole ones.
	const pixels = new Uint16Array(CELLS * CELLS);
	const texture = new DataTexture(pixels, CELLS, CELLS, RedFormat, HalfFloatType);
	texture.magFilter = LinearFilter;
	texture.minFilter = LinearFilter;
	texture.needsUpdate = true;

	const shadows = Array.from({ length: floats }, () => new Vector4());
	const uniforms = {
		heights: { value: texture },
		time: { value: 0 },
		light: { value: 1 },
		eye: { value: new Vector3() },
		sea: { value: new Color() },
		pale: { value: new Color() },
		sun: { value: sun },
		shadows: { value: shadows },
	};
	const material = new ShaderMaterial({
		uniforms,
		vertexShader: VERTEX,
		fragmentShader: fragment(floats),
	});
	scene.add(new Mesh(new PlaneGeometry(WIDTH, WIDTH).rotateX(-Math.PI / 2), material));
	let waiting = 0;

	return {
		eye: uniforms.eye.value,
		press: ripples.press,

		/** From 0, the day, to 1, the night. */
		setNight(night: number) {
			uniforms.sea.value.lerpColors(SEA.day, SEA.night, night);
			uniforms.pale.value.lerpColors(PALE.day, PALE.night, night);
			uniforms.light.value = 1 - night * 0.65;
		},

		shade(list: readonly Floating[]) {
			for (const [i, { x, z, radius }] of list.entries()) {
				shadows[i]?.set(x, z, 0, radius);
			}
		},

		/** The waves move at the same speed on any screen, in whole steps. */
		flow(seconds: number, time: number) {
			uniforms.time.value = time;
			waiting += seconds;

			if (waiting < STEP) {
				return;
			}

			for (; waiting >= STEP; waiting -= STEP) {
				ripples.spread();
			}

			for (const [i, height] of ripples.heights().entries()) {
				pixels[i] = DataUtils.toHalfFloat(height);
			}

			texture.needsUpdate = true;
		},

		dispose: () => texture.dispose(),
	};
}
