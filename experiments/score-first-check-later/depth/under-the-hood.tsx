import { ActionButton } from "@workspace/design-system/components/action-button";
import { Code } from "@workspace/design-system/components/code";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { ms } from "../timeline/read-timeline";
import type { LikeEvent, Side } from "../try-it/events";
import { Part } from "./part";
import { requestsIn } from "./read-press";

type UnderTheHoodProps = {
	/** The visitor's last press, once there is one. */
	events?: LikeEvent[];
	/** The Reference Trace, shown until then. */
	recorded: LikeEvent[];
	/** What each type of event means, in plain words. */
	vocabulary: Record<string, string>;
	waiting: boolean;
	onPressQuickly: (first: Side, second: Side) => void;
};

/** CONTEXT.md: Depth. The raw Trace of the visitor's press, and what two quick presses really do. */
export function UnderTheHood(props: UnderTheHoodProps) {
	const { events, recorded, vocabulary, waiting, onPressQuickly } = props;
	const press = (first: Side, second: Side) => () => onPressQuickly(first, second);

	return (
		<Stack gap={6}>
			<Part title="Press twice, quickly">
				<Text>These buttons press the hearts above, 0.1 s apart. Then read the events.</Text>
				<Stack row>
					<ActionButton disabled={waiting} onClick={press("guesses", "guesses")}>
						The same heart twice
					</ActionButton>
					<ActionButton disabled={waiting} onClick={press("waits", "guesses")}>
						One heart, then the other
					</ActionButton>
				</Stack>
				{/* Room for the longest answer, so that the events never move. */}
				<div className="min-h-24 md:min-h-12" role="status">
					{events && <Text>{requestsIn(events)}</Text>}
				</div>
			</Part>
			<Part title={events ? "The events of your last press" : "The events of a recorded press"}>
				<RawEvents events={events ?? recorded} vocabulary={vocabulary} />
				<Text size="small" tone="quiet">
					Times count from the first press. The wait added by Slow time is left out.
				</Text>
			</Part>
			<Part title="Why the second request waits">
				<Text>
					Next.js sends a client’s Server Actions one at a time. The second request leaves once the
					first one has ended, so the answers keep the order of your presses.
				</Text>
				<Text>
					Async actions in general have no such queue. With two <Code>fetch</Code> calls, the second
					can finish first, and an old answer can then replace a newer one. Each heart here also
					ignores a press while it waits, so presses never pile up.
				</Text>
			</Part>
		</Stack>
	);
}

type RawEventsProps = Pick<UnderTheHoodProps, "vocabulary"> & { events: LikeEvent[] };

/** Each event as the page recorded it, with its meaning. */
function RawEvents({ events, vocabulary }: RawEventsProps) {
	return (
		<ol className="flex flex-col rounded-control bg-soft px-3 md:px-4">
			{events.map(({ type, t, data }, index) => (
				<li
					className="flex gap-3 border-line py-2 text-sm not-first:border-t-2"
					// Events are only ever added at the end.
					key={index}
				>
					<span className="w-16 shrink-0 font-semibold tabular-nums">{ms(t)}</span>
					<div className="flex min-w-0 flex-col">
						<span className="break-words font-mono">
							<strong>{type}</strong> {JSON.stringify(data)}
						</span>
						<span className="text-quiet">{vocabulary[type]}</span>
					</div>
				</li>
			))}
		</ol>
	);
}
