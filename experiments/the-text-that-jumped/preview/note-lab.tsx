"use client";

import { Stack } from "@workspace/design-system/components/stack";
import { useState } from "react";
import { Timeline } from "./timeline/timeline";
import type { PressTrace } from "./try-it/events";
import { createRecorder, type Recorder, useTrace } from "./try-it/recorder";
import { TryIt } from "./try-it/try-it";

/** The Reference Trace, and the Next.js version it was recorded on. */
type Recorded = { trace: PressTrace; on: string };

/** The list and the timeline of its last press. Nothing here changes, so nothing here renders the list again. */
export function NoteLab({ recorded }: { recorded: Recorded }) {
	const [recorder] = useState(() => createRecorder());

	return (
		<Stack gap={8}>
			<TryIt recorder={recorder} />
			<LastPress recorded={recorded} recorder={recorder} />
		</Stack>
	);
}

/** The only part that follows the recorder. It shows the Reference Trace until the visitor adds a row. */
function LastPress({ recorded, recorder }: { recorded: Recorded; recorder: Recorder }) {
	const trace = useTrace(recorder);

	return trace ? (
		<Timeline trace={trace} />
	) : (
		<Timeline recordedOn={recorded.on} trace={recorded.trace} />
	);
}
