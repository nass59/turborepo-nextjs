import { ActionButton } from "@workspace/design-system/components/action-button";
import { Code } from "@workspace/design-system/components/code";
import { DepthPart } from "@workspace/design-system/components/depth";
import { EventList } from "@workspace/design-system/components/event-list";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { ms } from "../timeline/read-timeline";
import type { LikeEvent, Side } from "../try-it/events";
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
			<DepthPart title="Press twice, quickly">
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
			</DepthPart>
			<DepthPart
				title={events ? "The events of your last press" : "The events of a recorded press"}
			>
				<EventList events={events ?? recorded} time={({ t }) => ms(t)} vocabulary={vocabulary} />
				<Text size="small" tone="quiet">
					Times count from the first press. The wait added by Slow time is left out.
				</Text>
			</DepthPart>
			<DepthPart title="Why the second request waits">
				<Text>
					Next.js sends a client’s Server Actions one at a time. The second request leaves once the
					first one has ended, so the answers keep the order of your presses.
				</Text>
				<Text>
					Async actions in general have no such queue. With two <Code>fetch</Code> calls, the second
					can finish first, and an old answer can then replace a newer one. Each heart here also
					ignores a press while it waits, so presses never pile up.
				</Text>
			</DepthPart>
		</Stack>
	);
}
