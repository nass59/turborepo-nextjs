import { DepthPart } from "@workspace/design-system/components/depth";
import { EventList } from "@workspace/design-system/components/event-list";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { duration } from "../timeline/read-timeline";
import type { PressTrace } from "../try-it/events";
import { type Recorder, useTrace } from "../try-it/recorder";
import { BottomList } from "./bottom-list";

type UnderTheHoodProps = {
	recorder: Recorder;
	/** The Reference Trace, shown until the visitor's first press. */
	recorded: PressTrace;
	/** What each type of event means, in plain words. */
	vocabulary: Record<string, string>;
};

/** The press is where the time starts: only what follows it can take "less than 1 ms". */
const timeOf = ({ type, t }: PressTrace[number]) => (type === "pressed" ? "0 ms" : duration(t));

/** CONTEXT.md: Depth. The raw Trace of the visitor's press, and a press where the index does no harm. */
export function UnderTheHood({ recorder, recorded, vocabulary }: UnderTheHoodProps) {
	const trace = useTrace(recorder);

	return (
		<Stack gap={6}>
			<DepthPart title={trace ? "The events of your last press" : "The events of a recorded press"}>
				<Text>
					React compares the keys before and after. A key it finds again keeps its box. A key that
					is gone loses it, and a new key gets a new one.
				</Text>
				<EventList events={trace ?? recorded} time={timeOf} vocabulary={vocabulary} />
				<Text>
					What you type here lives in the box itself, not in the row’s data. So it goes where the
					box goes, and leaves with it.
				</Text>
			</DepthPart>
			<DepthPart title="Add at the bottom instead">
				<Text>This list uses the index too. Add a row, and look at Ada’s note.</Text>
				<BottomList />
			</DepthPart>
		</Stack>
	);
}
