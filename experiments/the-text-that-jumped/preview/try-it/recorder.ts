import { useSyncExternalStore } from "react";
import { type Box, compareBoxes, type KeyChoice, type PressTrace } from "./events";

export type Recorder = ReturnType<typeof createRecorder>;

/**
 * Measures each press, and keeps the Trace of the last one. A store outside React's state: only what subscribes to it
 * renders again, never the list, whose random keys would lose the notes.
 */
export function createRecorder(now = () => performance.now()) {
	let trace: PressTrace | undefined;
	const subscribers = new Set<() => void>();

	function publish(next: PressTrace | undefined) {
		trace = next;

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

			publish([{ type: "pressed", t: 0, data: { key } }, ...compareBoxes(before, readBoxes(), t)]);
		},

		/** The list was put back: there is no last press any more. */
		forget: () => publish(undefined),

		trace: () => trace,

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
