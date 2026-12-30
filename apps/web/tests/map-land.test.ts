import { BoxGeometry } from "three";
import { describe, expect, it } from "vite-plus/test";
import { makeKit } from "@/components/archipelago/scene/build";
import { LOOKS } from "@/components/archipelago/scene/looks";
import { cyclePath } from "@/components/archipelago/terrain";

describe("makeKit", () => {
	it("puts a part where its turned and moved kit says", () => {
		const kit = makeKit();

		kit.at({ x: 5, turn: Math.PI / 2 }).add(new BoxGeometry(0.2, 0.2, 0.2), "#ffffff", { x: 2 });
		const whole = kit.finish();
		whole?.computeBoundingSphere();
		const middle = whole?.boundingSphere?.center;

		expect(middle?.x).toBeCloseTo(5);
		expect(middle?.z).toBeCloseTo(-2);
	});

	it("makes one shape of all its parts, and nothing of none", () => {
		const kit = makeKit();
		kit.add(new BoxGeometry(), "#ffffff");
		kit.add(new BoxGeometry(), "#000000", { x: 2 });

		expect(kit.finish()?.getAttribute("position").count).toBe(72);
		expect(makeKit().finish()).toBeNull();
	});
});

describe("Soleya", () => {
	it("keeps houses and palms off its cycle path", () => {
		const { town, palms } = LOOKS.soleya;

		for (let x = -2.7; x <= 2.7; x += 0.3) {
			const spot = { x, y: 0.2, z: cyclePath(x) };

			expect(town?.here(spot)).toBe(false);
			expect(palms.here?.(spot)).toBe(false);
		}
	});
});
