import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { duration } from "../timeline/read-timeline";
import type { PressTrace } from "../try-it/events";
import { BottomList } from "./bottom-list";
import { Part } from "./part";

type UnderTheHoodProps = {
	/** The visitor's last press, once there is one. */
	trace?: PressTrace;
	/** The Reference Trace, shown until then. */
	recorded: PressTrace;
	/** What each type of event means, in plain words. */
	vocabulary: Record<string, string>;
};

/** CONTEXT.md: Depth. The raw Trace of the visitor's press, and a press where the index does no harm. */
export function UnderTheHood({ trace, recorded, vocabulary }: UnderTheHoodProps) {
	return (
		<Stack gap={6}>
			<Part title={trace ? "The events of your last press" : "The events of a recorded press"}>
				<Text>
					React compares the keys before and after. A key it finds again keeps its box. A key that
					is gone loses it, and a new key gets a new one.
				</Text>
				<RawEvents events={trace ?? recorded} vocabulary={vocabulary} />
				<Text>
					What you type here lives in the box itself, not in the row’s data. So it goes where the
					box goes, and leaves with it.
				</Text>
			</Part>
			<Part title="Add at the bottom instead">
				<Text>This list uses the index too. Add a row, and look at Ada’s note.</Text>
				<BottomList />
			</Part>
		</Stack>
	);
}

type RawEventsProps = Pick<UnderTheHoodProps, "vocabulary"> & { events: PressTrace };

/** Each event as the page recorded it, with its meaning. */
function RawEvents({ events, vocabulary }: RawEventsProps) {
	return (
		<ol className="flex flex-col rounded-control bg-soft px-3 md:px-4">
			{events.map(({ type, t, data }, index) => (
				<li
					className="flex gap-3 border-line py-2 text-sm not-first:border-t-2"
					// An event has no state, so its place is enough to name it.
					key={index}
				>
					<span className="w-16 shrink-0 font-semibold tabular-nums">
						{type === "pressed" ? "0 ms" : duration(t)}
					</span>
					<div className="flex min-w-0 flex-col">
						<span className="wrap-anywhere font-mono">
							<strong>{type}</strong> {JSON.stringify(data)}
						</span>
						<span className="text-quiet">{vocabulary[type]}</span>
					</div>
				</li>
			))}
		</ol>
	);
}
