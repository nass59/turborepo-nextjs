"use client";

import { Depth } from "@workspace/design-system/components/depth";
import { EventList } from "@workspace/design-system/components/event-list";
import { Stack } from "@workspace/design-system/components/stack";
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import { PlainWords } from "./depth/plain-words";
import { UnderTheHood } from "./depth/under-the-hood";
import { UsingItWell } from "./depth/using-it-well";
import { TRY_IT } from "./parts";
import { Prediction } from "./prediction/prediction";
import { quoteOf } from "./quote-of";
import { duration } from "./timeline/read-timeline";
import { Timeline, WaitingTimeline } from "./timeline/timeline";
import type { PressTrace } from "./try-it/events";
import { createRecorder, type Recorder, usePicked, useTrace } from "./try-it/recorder";
import { TryIt, type TryItHandle } from "./try-it/try-it";

/** The Reference Trace, and the Next.js version it was recorded on. */
type Recorded = { trace: PressTrace; on: string };

type NoteLabProps = {
	recorded: Recorded;
	/** What each type of event means, in plain words. */
	vocabulary: Record<string, string>;
	/** The lines of the Demo that X-ray shows, by name. */
	quotes?: Record<string, string>;
	/** What the page shows between the Prediction and Depth. */
	children: ReactNode;
};

/**
 * The list and every part that follows its presses: the timeline, the Prediction and Depth. Nothing here changes, so
 * nothing here renders the list again: each part follows the recorder by itself.
 */
export function NoteLab({ recorded, vocabulary, quotes, children }: NoteLabProps) {
	const [recorder] = useState(() => createRecorder());
	const tryIt = useRef<TryItHandle>(null);

	return (
		<Stack gap={8}>
			<Stack gap={8} narrow>
				<div className="scroll-mt-6" id={TRY_IT}>
					<TryIt recorder={recorder} ref={tryIt} />
				</div>
				<LastPress
					quotes={quotes}
					recorded={recorded}
					recorder={recorder}
					vocabulary={vocabulary}
				/>
				<Prediction onPickRandom={() => tryIt.current?.choose("random")} recorder={recorder} />
			</Stack>
			{children}
			<Stack narrow>
				<Depth
					plainWords={
						<PlainWords onAddWith={(key) => tryIt.current?.addWith(key)} recorder={recorder} />
					}
					underTheHood={<UnderTheHood />}
					usingItWell={<UsingItWell />}
				/>
			</Stack>
		</Stack>
	);
}

/** The press is where the time starts: only what follows it can take "less than 1 ms". */
const timeOf = ({ type, t }: PressTrace[number]) => (type === "pressed" ? "0 ms" : duration(t));

type LastPressProps = Pick<NoteLabProps, "recorded" | "vocabulary" | "quotes"> & {
	recorder: Recorder;
};

/**
 * The timeline and its events: the Reference Trace at first, then the visitor's own press. A key with no press yet has
 * nothing to draw and no events, but the timeline's card, and only that one, stays as tall as the last timeline: a
 * shorter one would pull the Prediction's button off the screen.
 */
function LastPress({ recorded, recorder, vocabulary, quotes }: LastPressProps) {
	const trace = useTrace(recorder);
	const picked = usePicked(recorder);
	const card = useRef<HTMLDivElement>(null);
	const [height, setHeight] = useState(0);

	// The recorder tells its subscribers before React changes this card, so this measures the one about to go.
	useEffect(() => recorder.subscribe(() => setHeight(card.current?.offsetHeight ?? 0)), [recorder]);

	if (picked) {
		return (
			<div
				className="grid min-h-(--last-height)"
				ref={card}
				style={{ "--last-height": `${height}px` } as CSSProperties}
			>
				<WaitingTimeline picked={picked} />
			</div>
		);
	}

	const shown = trace ?? recorded.trace;
	const [press] = shown;

	return (
		<>
			<div ref={card}>
				{trace ? (
					<Timeline trace={trace} />
				) : (
					<Timeline recordedOn={recorded.on} trace={recorded.trace} />
				)}
			</div>
			<EventList
				codeOf={(event) => quoteOf(event, press.data.key, quotes)}
				events={shown}
				recorded={!trace}
				time={timeOf}
				vocabulary={vocabulary}
			/>
		</>
	);
}
