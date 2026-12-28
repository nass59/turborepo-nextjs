"use client";

import { useState } from "react";
import { createRecorder, type Recorder, useTrace } from "../../try-it/recorder";
import { TryIt } from "../../try-it/try-it";

/** The component the site runs, with its Trace written on the page for `record.ts` to read. */
export default function Page() {
	const [recorder] = useState(() => createRecorder());

	return (
		<main>
			<TryIt recorder={recorder} />
			<LastPress recorder={recorder} />
		</main>
	);
}

/** Apart from the list, as on the site: showing a Trace must not render the list again. */
function LastPress({ recorder }: { recorder: Recorder }) {
	return <pre id="trace">{JSON.stringify(useTrace(recorder) ?? [])}</pre>;
}
