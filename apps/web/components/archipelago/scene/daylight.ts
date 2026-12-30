import {
	Color,
	DirectionalLight,
	Fog,
	HemisphereLight,
	type MeshBasicMaterial,
	type MeshLambertMaterial,
	type Scene,
	Vector3,
} from "three";
import { clamp, mix } from "../terrain";
import { MORNING, NIGHT } from "../hours";
import type { addSea } from "./sea";

/** The light from morning, through day and sunset, to night. The site's own colours, in purpose.css, come from day and night. */
const HOURS = [
	{
		sky: "#ffd9bd",
		deep: "#4db5bd",
		pale: "#a9e6d2",
		foam: "#fff7ea",
		sun: "#ffc79a",
		ground: "#c99a8a",
		sunPower: 2.4,
		skyPower: 1.5,
		sunAt: new Vector3(-26, 14, 10),
		lamps: 0.25,
	},
	{
		sky: "#9fe3ee",
		deep: "#1fa3ba",
		pale: "#86e4d3",
		foam: "#ffffff",
		sun: "#fff1d0",
		ground: "#8fc7bd",
		sunPower: 2.7,
		skyPower: 1.75,
		sunAt: new Vector3(-12, 30, 14),
		lamps: 0,
	},
	{
		sky: "#ff9d6e",
		deep: "#c25a69",
		pale: "#ffab84",
		foam: "#ffe6c4",
		sun: "#ff9a5a",
		ground: "#a85a78",
		sunPower: 3,
		skyPower: 1.25,
		sunAt: new Vector3(28, 10, 4),
		lamps: 0.7,
	},
	{
		sky: "#101d4d",
		deep: "#142a66",
		pale: "#285a94",
		foam: "#8fd0e8",
		sun: "#8ea8ff",
		ground: "#2b2f6b",
		sunPower: 0.9,
		skyPower: 0.75,
		sunAt: new Vector3(14, 26, -10),
		lamps: 1,
	},
] as const;

type Lit = {
	scene: Scene;
	sea: ReturnType<typeof addSea>;
	windows: MeshBasicMaterial;
	beam: MeshBasicMaterial;
	/** The sails that carry a logo: lanterns light them by night. */
	sails: MeshLambertMaterial[];
};

export function addDaylight({ scene, sea, windows, beam, sails }: Lit) {
	const sky = new Color();
	const fog = new Fog(sky);
	scene.background = sky;
	scene.fog = fog;

	const fromSky = new HemisphereLight();
	const sun = new DirectionalLight();
	sun.castShadow = true;
	sun.shadow.mapSize.set(2048, 2048);
	sun.shadow.normalBias = 0.04;
	Object.assign(sun.shadow.camera, {
		left: -26,
		right: 26,
		top: 26,
		bottom: -26,
		near: 1,
		far: 100,
	});
	scene.add(fromSky, sun, sun.target);
	const sunAt = new Vector3();

	/** `hour` goes from MORNING to NIGHT. */
	function setHour(hour: number) {
		const before = clamp(Math.floor(hour), MORNING, NIGHT - 1);
		const t = hour - before;
		// Safe: `before` is never the last hour.
		const a = HOURS[before]!;
		const b = HOURS[before + 1]!;
		const blend = (colour: Color, key: "sky" | "deep" | "pale" | "foam" | "sun" | "ground") =>
			colour.set(a[key]).lerp(new Color(b[key]), t);

		blend(sky, "sky");
		fog.color.copy(sky);
		sea.haze.value.copy(sky);
		blend(sea.deep.value, "deep");
		blend(sea.pale.value, "pale");
		blend(sea.foam.value, "foam");
		blend(sun.color, "sun");
		blend(fromSky.color, "sky").lerp(new Color("#ffffff"), 0.5);
		blend(fromSky.groundColor, "ground");
		sun.intensity = mix(a.sunPower, b.sunPower, t);
		fromSky.intensity = mix(a.skyPower, b.skyPower, t);
		sunAt.lerpVectors(a.sunAt, b.sunAt, t);

		const lamps = mix(a.lamps, b.lamps, t);
		windows.color.set("#2b5f6b").lerp(new Color("#ffdb70"), lamps);
		beam.opacity = clamp(lamps - 0.4) * 0.4;

		for (const sail of sails) {
			sail.emissiveIntensity = lamps * 0.6;
		}
	}

	/** Keeps the shadows sharp around what the camera looks at. */
	function lightUp(x: number, z: number) {
		sun.target.position.set(x, 0, z);
		sun.position.copy(sun.target.position).add(sunAt);
	}

	function setHaziness(haziness: number) {
		Object.assign(fog, { near: 45 * haziness, far: 105 * haziness });
		sea.haziness.value = haziness;
	}

	return { setHour, lightUp, setHaziness };
}
