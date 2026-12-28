import { Card } from "@workspace/design-system/components/card";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import type { ReactNode } from "react";

type Listed = { type: string; t: number; data: object };

type EventListProps<Event extends Listed> = {
	/** In the order they happened. */
	events: readonly Event[];
	/** What each type of event means, in plain words. */
	vocabulary: Record<string, string>;
	/** When it happened, as the page writes its times. */
	time: (event: Event) => string;
	/** Whether they come from a recorded press, not from the visitor's own. */
	recorded: boolean;
	/** A note under the list. */
	children?: ReactNode;
};

/**
 * CONTEXT.md: X-ray. The events of a Trace as the page recorded them, each with its time and its meaning. It goes under
 * the page's timeline, and shows only with X-ray on.
 */
export function EventList<Event extends Listed>(props: EventListProps<Event>) {
	const { events, vocabulary, time, recorded, children } = props;

	return (
		<div className="hidden in-data-xray:block">
			<Card runs="Measured in the browser">
				<Stack>
					<Text size="heading">
						{recorded ? "The events of a recorded press" : "The events of your last press"}
					</Text>
					<ol className="flex flex-col rounded-control bg-soft px-3 md:px-4">
						{events.map((event, index) => (
							<li
								className="flex gap-3 border-line py-2 text-sm not-first:border-t-2"
								// An event has no state, so its place is enough to name it.
								key={index}
							>
								<span className="w-16 shrink-0 font-semibold tabular-nums">{time(event)}</span>
								<div className="flex min-w-0 flex-col">
									{/* A long value without a space must not push the page sideways. */}
									<span className="wrap-anywhere font-mono">
										<strong>{event.type}</strong> {JSON.stringify(event.data)}
									</span>
									<span className="text-quiet">{vocabulary[event.type]}</span>
								</div>
							</li>
						))}
					</ol>
					{children}
				</Stack>
			</Card>
		</div>
	);
}
