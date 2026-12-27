"use client";

import { Stack } from "@workspace/design-system/components/stack";
import { Timeline } from "./timeline/timeline";
import type { LikeEvent } from "./try-it/events";
import { useRecorder } from "./try-it/recorder";
import { TryIt } from "./try-it/try-it";

/** The Reference Trace, and the Next.js version it was recorded on. */
type Recorded = { events: LikeEvent[]; on: string };

/** The two like buttons and their timeline: it shows the Reference Trace until the visitor's first press. */
export function LikeLab({ recorded }: { recorded: Recorded }) {
	const { recorder, events } = useRecorder();

	return (
		<Stack gap={8}>
			<TryIt recorder={recorder} />
			{events ? (
				<Timeline events={events} />
			) : (
				<Timeline events={recorded.events} recordedOn={recorded.on} />
			)}
		</Stack>
	);
}
