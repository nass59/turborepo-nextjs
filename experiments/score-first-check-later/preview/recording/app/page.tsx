"use client";

import { useRecorder } from "../../try-it/recorder";
import { TryIt } from "../../try-it/try-it";

/** The component the site runs, with its Trace written on the page for `record.ts` to read. */
export default function Page() {
	const { recorder, events } = useRecorder();

	return (
		<main>
			<TryIt recorder={recorder} />
			<pre id="trace">{JSON.stringify(events ?? [])}</pre>
		</main>
	);
}
