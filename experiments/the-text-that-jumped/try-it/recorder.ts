import { useSyncExternalStore } from "react";
import { type Box, compareBoxes, type KeyChoice, type PressTrace } from "./events";

export type Recorder = ReturnType<typeof createRecorder>;

/**
 * Measures each press, and keeps the Trace of the last one. A store outside React's state: only what subscribes to it
 * renders again, never the list, whose random keys would lose the notes.
 */
export function createRecorder(now = () => performance.now()) {
	let trace: PressTrace | undefined;
	let picked: KeyChoice | undefined;
	let randomPresses = 0;
	const subscribers = new Set<() => void>();

	function publish() {
		for (const notify of subscribers) {
			notify();
		}
	}

	return {
		/** `readBoxes`: the boxes on the page now. `commit`: changes the page, and returns once React has done it. */
		press(key: KeyChoice, readBoxes: () => Box[], commit: () => void) {
			const before = readBoxes();
			const start = now();
			commit();
			const t = Math.round((now() - start) * 10) / 10;

			trace = [{ type: "pressed", t: 0, data: { key } }, ...compareBoxes(before, readBoxes(), t)];
			picked = undefined;

			if (key === "random") {
				randomPresses++;
			}

			publish();
		},

		/** The list was put back, with this key: there is no last press any more. */
		forget(key: KeyChoice) {
			trace = undefined;
			picked = key;
			publish();
		},

		trace: () => trace,

		/** The key of a list that was put back, until a row is added to it. */
		picked: () => picked,

		/** How many rows were added with a random key, since the page opened. */
		randomPresses: () => randomPresses,

		subscribe(notify: () => void) {
			subscribers.add(notify);

			return () => {
				subscribers.delete(notify);
			};
		},
	};
}

/** The Trace of the visitor's last press, or undefined before the first one. */
export const useTrace = (recorder: Recorder) =>
	useSyncExternalStore(recorder.subscribe, recorder.trace, () => undefined);

/** The key of a list that was put back and waits for a row, or undefined. */
export const usePicked = (recorder: Recorder) =>
	useSyncExternalStore(recorder.subscribe, recorder.picked, () => undefined);

/** How many rows the visitor has added with a random key. */
export const useRandomPresses = (recorder: Recorder) =>
	useSyncExternalStore(recorder.subscribe, recorder.randomPresses, () => 0);
