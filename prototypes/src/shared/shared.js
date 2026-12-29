import "./shared.css";
import { AIR_ROUTES, directFrom, findIsland, ISLANDS } from "../../../apps/web/lib/islands.ts";

export { AIR_ROUTES, directFrom, findIsland, ISLANDS };

/** Where each island lies, in km from Maravelle: east, south. */
export const PLACE = {
	maravelle: [0, 0],
	soleya: [100, 22],
	montalba: [-112, -22],
	"brisa-cay": [54, 68],
	cocorane: [-72, 72],
	"isla-perdida": [42, -122],
};

export function minutes(a, b) {
	const [ax, ay] = PLACE[a];
	const [bx, by] = PLACE[b];

	return Math.round((Math.hypot(ax - bx, ay - by) / 6 + 8) / 5) * 5;
}

export const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const $ = (query) => document.querySelector(query);
export const clamp = (n, low = 0, high = 1) => Math.min(high, Math.max(low, n));
export const mix = (a, b, t) => a + (b - a) * t;
/** Move a towards b, the same at any frame rate. */
export const ease = (a, b, speed, dt) => mix(a, b, 1 - Math.exp(-speed * dt));

/** Runs `frame(dt, time)` while the tab is visible. */
export function loop(frame) {
	let last = performance.now();
	const tick = (now) => {
		frame(clamp((now - last) / 1000, 0, 0.05), now / 1000);
		last = now;
		requestAnimationFrame(tick);
	};

	requestAnimationFrame(tick);
}

// The bar that moves between prototypes. It is not part of any design.
const NAMES = ["archipelago", "departures", "window-seat", "ticket", "pool"];
const bar = document.createElement("nav");
bar.className = "switch";
bar.ariaLabel = "Prototypes";
bar.innerHTML = NAMES.map(
	(name, i) =>
		`<a href="${i + 1}-${name}.html" aria-label="Prototype ${i + 1}, ${name}"${location.pathname.includes(`${i + 1}-${name}`) ? ' aria-current="page"' : ""}>${i + 1}</a>`,
).join("");
document.body.append(bar);
