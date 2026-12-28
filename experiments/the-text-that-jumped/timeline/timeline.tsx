import { Card } from "@workspace/design-system/components/card";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import type { ReactNode } from "react";
import type { KeyChoice, PressTrace, Shown } from "../try-it/events";
import { KEY_WORDS, type Lane, readTimeline } from "./read-timeline";

/** Where each bar stands, before and after the press, and how it looks. Its name is written above it too. */
const BARS: Record<Lane["state"], string> = {
	Kept: "col-span-2 grid-cols-2 border-text bg-surface",
	New: "col-start-2 border-dashed border-text bg-surface",
	Removed: "hatched col-start-1 border-dashed border-waiting",
};

type TimelineProps = {
	trace: PressTrace;
	/** The Next.js version of the Reference Trace, while the visitor hasn't added a row. */
	recordedOn?: string;
};

/** What React did with each input box when a row was added: one lane per box, before and after the press. */
export function Timeline({ trace, recordedOn }: TimelineProps) {
	const { key, done, lanes } = readTimeline(trace);

	return (
		<TimelineCard
			about={
				recordedOn
					? `Recorded earlier, on Next.js ${recordedOn}, with ${key} as the key. Add a row to see your own press.`
					: `Your last press, measured in your browser, with ${key} as the key.`
			}
		>
			<Chart lanes={lanes} />
			{/* A long note without a space must not push the page sideways. */}
			<div className="wrap-anywhere">
				<Stack gap={2}>
					{lanes.map(({ title, words }) => (
						<Text key={title}>
							<strong>{title}:</strong> {words}
						</Text>
					))}
				</Stack>
			</div>
			<Text size="small" tone="quiet">
				React changed the page in {done}. Nothing here waits for a server, so Slow time changes
				nothing.
			</Text>
		</TimelineCard>
	);
}

/** The timeline of a list that was put back: no row was added since, so there is nothing to draw. */
export function WaitingTimeline({ picked }: { picked: KeyChoice }) {
	return <TimelineCard about={`Key: ${KEY_WORDS[picked]}. Add a row to see what happens.`} />;
}

/** `about`: the press it shows, or the one it waits for. */
function TimelineCard({ about, children }: { about: string; children?: ReactNode }) {
	return (
		<Card runs="Measured in the browser">
			<Stack gap={6}>
				<Stack gap={2}>
					<Text size="heading">What happened to each box</Text>
					<Text>{about}</Text>
				</Stack>
				{children}
			</Stack>
		</Card>
	);
}

/** The drawing. Hidden from screen readers: the words below it say the same. */
function Chart({ lanes }: { lanes: Lane[] }) {
	return (
		<div aria-hidden className="relative isolate flex flex-col gap-3">
			<div className="flex justify-between font-semibold text-sm">
				<span>Before</span>
				<span>Your press</span>
				<span>After</span>
			</div>
			{lanes.map(({ title, state, before, after, renamed }) => (
				<div className="flex flex-col gap-1" key={title}>
					<span className="relative z-10 self-start bg-surface pr-2 text-sm">
						<strong>{title}</strong> {state}
					</span>
					<div className="grid grid-cols-2 rounded-control bg-soft">
						<div className={`grid rounded-control border-2 ${BARS[state]}`}>
							{before && <BoxText box={before} />}
							{after && <BoxText box={after} renamed={renamed} />}
						</div>
					</div>
				</div>
			))}
			<span className="absolute top-6 bottom-0 left-1/2 w-0.5 -translate-x-1/2 bg-text" />
		</div>
	);
}

/** The name beside a box and the note in it. One that doesn't fit is cut: the words below have it whole. */
function BoxText({ box: { name, note }, renamed = false }: { box: Shown; renamed?: boolean }) {
	return (
		<span className="flex min-w-0 flex-col items-start gap-1 p-2 text-sm md:px-4">
			<span
				className={`rounded-control px-1 font-semibold ${renamed ? "bg-text text-surface" : "bg-surface"}`}
			>
				{name}
			</span>
			<span className={`max-w-full truncate bg-surface px-1 ${note ? "" : "text-quiet"}`}>
				{note ? `“${note}”` : "empty"}
			</span>
		</span>
	);
}
