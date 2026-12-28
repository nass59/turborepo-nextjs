"use client";

import { Depth } from "@workspace/design-system/components/depth";
import { EventList } from "@workspace/design-system/components/event-list";
import { JumpLink } from "@workspace/design-system/components/jump-link";
import { usePrediction } from "@workspace/design-system/components/prediction";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { type ReactNode, useRef, useState } from "react";
import { PlainWords } from "./depth/plain-words";
import { differenceIn } from "./depth/read-press";
import { UnderTheHood } from "./depth/under-the-hood";
import { UsingItWell } from "./depth/using-it-well";
import { DEPTH, PREDICTION } from "./parts";
import { Prediction, RIGHT } from "./prediction/prediction";
import { quoteOf } from "./quote-of";
import { ms } from "./timeline/read-timeline";
import { Timeline } from "./timeline/timeline";
import { isRunning, type LikeEvent } from "./try-it/events";
import { useRecorder } from "./try-it/recorder";
import { TryIt, type TryItHandle } from "./try-it/try-it";

type LikeLabProps = {
	/** The Reference Trace, and the Next.js version it was recorded on. */
	recorded: { events: LikeEvent[]; on: string };
	/** What each type of event means, in plain words. */
	vocabulary: Record<string, string>;
	/** The lines of the Demo that X-ray shows, by name. */
	quotes?: Record<string, string>;
	/** What the page shows between the Prediction and Depth. */
	children: ReactNode;
};

/** The server's clock is not the browser's: of its work, only the length can be shown. */
const timeOf = (event: LikeEvent) =>
	event.type === "worked" ? `took ${ms(event.data.took)}` : ms(event.t);

/**
 * The two like buttons and every part that follows their presses: the timeline, its events, the Prediction and Depth. The
 * timeline and the events show the Reference Trace until the visitor's first press.
 */
export function LikeLab({ recorded, vocabulary, quotes, children }: LikeLabProps) {
	const { recorder, events, refusals } = useRecorder();
	const prediction = usePrediction(RIGHT, refusals);
	// Whether the last press the page made for the visitor was asked from Depth.
	const [comparing, setComparing] = useState(false);
	const tryIt = useRef<TryItHandle>(null);
	const waiting = isRunning(events ?? []);
	const difference = events && differenceIn(events);

	function watchRefusal() {
		setComparing(false);
		tryIt.current?.watch({ refuse: true });
	}

	function compare() {
		setComparing(true);
		tryIt.current?.watch({ refuse: false });
	}

	return (
		<Stack gap={8}>
			<Stack gap={8} narrow>
				<TryIt recorder={recorder} ref={tryIt}>
					{/* The hearts and the text that sent the visitor here don't fit on one screen. */}
					{comparing && difference && <JumpLink to={DEPTH}>Read the difference</JumpLink>}
					{!comparing && prediction.isAnswered && (
						<JumpLink to={PREDICTION}>Read the answer</JumpLink>
					)}
				</TryIt>
				{events ? (
					<Timeline events={events} />
				) : (
					<Timeline events={recorded.events} recordedOn={recorded.on} />
				)}
				<EventList
					codeOf={(event) => quoteOf(event, quotes)}
					events={events ?? recorded.events}
					recorded={!events}
					time={timeOf}
					vocabulary={vocabulary}
				>
					<Text size="small" tone="quiet">
						Times count from the first press. The wait added by Slow time is left out. The server
						measured how long it worked.
					</Text>
				</EventList>
				<div className="scroll-mt-6" id={PREDICTION}>
					<Prediction onWatch={watchRefusal} prediction={prediction} waiting={waiting} />
				</div>
			</Stack>
			{children}
			<Stack narrow>
				<div className="scroll-mt-6" id={DEPTH}>
					<Depth
						plainWords={
							<PlainWords difference={difference} onCompare={compare} waiting={waiting} />
						}
						underTheHood={
							<UnderTheHood
								events={events}
								onPressQuickly={(first, second) => tryIt.current?.pressQuickly(first, second)}
								waiting={waiting}
							/>
						}
						usingItWell={<UsingItWell />}
					/>
				</div>
			</Stack>
		</Stack>
	);
}
