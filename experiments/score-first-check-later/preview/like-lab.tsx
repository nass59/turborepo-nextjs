"use client";

import { Stack } from "@workspace/design-system/components/stack";
import { useRef } from "react";
import { JumpLink } from "./jump-link";
import { Prediction, usePrediction } from "./prediction/prediction";
import { Timeline } from "./timeline/timeline";
import { isRunning, type LikeEvent } from "./try-it/events";
import { useRecorder } from "./try-it/recorder";
import { TryIt, type TryItHandle } from "./try-it/try-it";

const PREDICTION = "prediction";

/** The Reference Trace, and the Next.js version it was recorded on. */
type Recorded = { events: LikeEvent[]; on: string };

/**
 * The two like buttons, their timeline and the Prediction, which all follow the same presses. The timeline shows the
 * Reference Trace until the visitor's first press.
 */
export function LikeLab({ recorded }: { recorded: Recorded }) {
	const { recorder, events, refusals } = useRecorder();
	const prediction = usePrediction(refusals);
	const tryIt = useRef<TryItHandle>(null);

	return (
		<Stack gap={8}>
			<TryIt recorder={recorder} ref={tryIt}>
				{/* The hearts and the answer don't fit on one screen. */}
				{prediction.answered && <JumpLink to={PREDICTION}>Read the answer</JumpLink>}
			</TryIt>
			{events ? (
				<Timeline events={events} />
			) : (
				<Timeline events={recorded.events} recordedOn={recorded.on} />
			)}
			<Prediction
				{...prediction}
				id={PREDICTION}
				onWatch={() => tryIt.current?.watchRefusal()}
				waiting={isRunning(events ?? [])}
			/>
		</Stack>
	);
}
