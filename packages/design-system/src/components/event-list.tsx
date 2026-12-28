type Listed = { type: string; t: number; data: object };

type EventListProps<Event extends Listed> = {
	/** In the order they happened. */
	events: readonly Event[];
	/** What each type of event means, in plain words. */
	vocabulary: Record<string, string>;
	/** When it happened, as the page writes its times. */
	time: (event: Event) => string;
};

/** The events of a Trace as the page recorded them, each with its time and its meaning. */
export function EventList<Event extends Listed>(props: EventListProps<Event>) {
	const { events, vocabulary, time } = props;

	return (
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
	);
}
