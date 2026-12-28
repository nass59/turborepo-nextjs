"use client";

import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@ui-sdk/react/collapsible";
import { Card } from "@workspace/design-system/components/card";
import { CodeLines } from "@workspace/design-system/components/code-lines";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { type ReactNode, useState } from "react";

type Listed = { type: string; t: number; data: object };

type EventListProps<Event extends Listed> = {
	/** In the order they happened. No two of them share both their type and their data: that is what names an event. */
	events: readonly Event[];
	/** What each type of event means, in plain words. */
	vocabulary: Record<string, string>;
	/** When it happened, as the page writes its times. */
	time: (event: Event) => string;
	/** The line of code behind an event, which the visitor can open. An event without one is plain text. */
	codeOf?: (event: Event) => string | undefined;
	/** Whether they come from a recorded press, not from the visitor's own. */
	recorded: boolean;
	/** A note under the list. */
	children?: ReactNode;
};

/** Without its time: Slow time moves it when the answer arrives, which would close the line being read. */
const nameOf = ({ type, data }: Listed) => `${type} ${JSON.stringify(data)}`;

/**
 * CONTEXT.md: X-ray. The events of a Trace as the page recorded them, each with its time, its meaning and the line of
 * code behind it, one line open at a time. It goes under the page's timeline, and shows only with X-ray on.
 */
export function EventList<Event extends Listed>(props: EventListProps<Event>) {
	const { events, vocabulary, time, codeOf, recorded, children } = props;
	const [opened, setOpened] = useState<string>();

	return (
		<div className="hidden in-data-xray:block">
			<Card runs="Measured in the browser">
				<Stack>
					<Text size="heading">
						{recorded ? "The events of a recorded press" : "The events of your last press"}
					</Text>
					<ol className="flex flex-col rounded-control bg-soft px-3 md:px-4">
						{events.map((event) => {
							const name = nameOf(event);

							return (
								<li className="border-line py-1 text-sm not-first:border-t-2" key={name}>
									<EventRow
										code={codeOf?.(event)}
										event={event}
										meaning={vocabulary[event.type]}
										onOpenChange={(open) => setOpened(open ? name : undefined)}
										open={opened === name}
										time={time(event)}
									/>
								</li>
							);
						})}
					</ol>
					{children}
				</Stack>
			</Card>
		</div>
	);
}

type EventRowProps = {
	event: Listed;
	time: string;
	meaning?: string;
	code?: string;
	open: boolean;
	onOpenChange: (open: boolean) => void;
};

/** One event: its time, then what happened, which is a button when there is a line of code to open. */
function EventRow({ event, time, meaning, code, open, onOpenChange }: EventRowProps) {
	const when = <span className="w-24 shrink-0 py-2 font-semibold tabular-nums">{time}</span>;
	// Only spans: a button can't hold a block.
	const what = (
		<span className="flex min-w-0 flex-col">
			{/* A long value without a space must not push the page sideways. */}
			<span className="wrap-anywhere font-mono">
				<strong>{event.type}</strong> {JSON.stringify(event.data)}
			</span>
			<span className="text-quiet group-hover:text-on-action">{meaning}</span>
		</span>
	);

	if (code === undefined) {
		return (
			<div className="flex gap-1">
				{when}
				<div className="min-w-0 flex-1 p-2">{what}</div>
			</div>
		);
	}

	return (
		<Collapsible className="flex flex-wrap gap-1" onOpenChange={onOpenChange} open={open}>
			{when}
			{/* ui-sdk draws the arrow, in a grey of its own: `after:text-current` keeps it readable on yellow. */}
			<CollapsibleTrigger className="group flex min-h-11 min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 rounded-control p-2 text-start font-normal text-sm text-text outline-none outline-focus transition duration-150 ease-out after:text-current hover:bg-action hover:text-on-action focus-visible:outline-3 focus-visible:outline-solid">
				{what}
			</CollapsibleTrigger>
			{/* Under the time too: beside it, a phone would leave a few letters per line. */}
			<CollapsiblePanel className="w-full pb-2">
				<CodeLines code={code} />
			</CollapsiblePanel>
		</Collapsible>
	);
}
