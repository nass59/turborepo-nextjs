export type Frame = {
	/** Calls to the graphics card, shadows included. */
	calls: number;
	triangles: number;
	/** JavaScript's share of the image, in milliseconds. */
	script: number;
	/** Since the image before, in milliseconds. */
	sinceLast: number;
	/** JavaScript and the graphics card together, in milliseconds. 0 unless `waits` is on. */
	whole: number;
};

export type Meter = {
	frames: Frame[];
	/** Waits for the graphics card after each image, to time it. It slows the page down. */
	waits: boolean;
	/** Bytes of shapes sent to the graphics card. */
	bytes: number;
};

declare global {
	interface Window {
		meter: Meter;
	}
}

/** Counts what a page draws in 3D, from outside: give it to Playwright's `addInitScript`. */
export function installMeter() {
	const meter: Meter = { frames: [], waits: false, bytes: 0 };
	window.meter = meter;
	const gl = WebGL2RenderingContext.prototype;
	let drawn: WebGL2RenderingContext | null = null;
	let calls = 0;
	let triangles = 0;
	let last = 0;

	const count = (context: WebGL2RenderingContext, mode: number, corners: number, times = 1) => {
		drawn = context;
		calls++;
		triangles += mode === context.TRIANGLES ? (corners / 3) * times : 0;
	};

	const { drawArrays, drawElements, drawArraysInstanced, drawElementsInstanced, bufferData } = gl;
	gl.drawArrays = function (mode, first, corners) {
		count(this, mode, corners);
		drawArrays.call(this, mode, first, corners);
	};

	gl.drawElements = function (mode, corners, type, offset) {
		count(this, mode, corners);
		drawElements.call(this, mode, corners, type, offset);
	};

	gl.drawArraysInstanced = function (mode, first, corners, times) {
		count(this, mode, corners, times);
		drawArraysInstanced.call(this, mode, first, corners, times);
	};

	gl.drawElementsInstanced = function (mode, corners, type, offset, times) {
		count(this, mode, corners, times);
		drawElementsInstanced.call(this, mode, corners, type, offset, times);
	};

	gl.bufferData = function (...sent: unknown[]) {
		const [, data] = sent;
		meter.bytes += ArrayBuffer.isView(data) ? data.byteLength : 0;
		// Safe: the arguments go through as they came, and `bufferData` has too many forms to list here.
		bufferData.apply(this, sent as Parameters<typeof bufferData>);
	};

	const request = window.requestAnimationFrame.bind(window);
	window.requestAnimationFrame = (run) =>
		request((now) => {
			calls = 0;
			triangles = 0;
			drawn = null;
			const start = performance.now();
			run(now);

			if (!drawn) {
				return;
			}

			const script = performance.now() - start;

			// Reading one pixel back is the one wait that no browser skips.
			// Safe: `drawn` was checked above, but TypeScript can't see that the calls inside `run` set it.
			if (meter.waits) {
				const { RGBA, UNSIGNED_BYTE }: WebGL2RenderingContext = drawn;
				(drawn as WebGL2RenderingContext).readPixels(
					0,
					0,
					1,
					1,
					RGBA,
					UNSIGNED_BYTE,
					new Uint8Array(4),
				);
			}

			const whole = meter.waits ? performance.now() - start : 0;
			meter.frames.push({ calls, triangles, script, sinceLast: now - last, whole });
			last = now;
		});
}
