import { expect, it } from "vite-plus/test";
import { paintWithVariables } from "@/components/island-model/file";

it("paints a drawing's file with the variables of the page", () => {
	expect(paintWithVariables('<path class="fill-none stroke-soil" d="M0 0"></path>')).toBe(
		'<path fill="none" stroke="var(--soil)" d="M0 0"></path>',
	);
	expect(paintWithVariables('<path class="fill-depth opacity-20"></path>')).toBe(
		'<path fill="var(--depth)" opacity="0.2"></path>',
	);
});

it("refuses a class that would be lost in the file", () => {
	expect(() => paintWithVariables('<g class="hidden"></g>')).toThrow('"hidden"');
});
