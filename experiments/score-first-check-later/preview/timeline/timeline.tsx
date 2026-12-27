import { Card } from "@workspace/design-system/components/card";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import type { CSSProperties, ReactNode } from "react";
import { type LikeEvent, NAMES, SIDES } from "../try-it/events";
import { HeartShape } from "../try-it/heart";
import { type Bar, readTimeline, type Timeline as Drawing } from "./read-timeline";

const BARS: Record<Bar["kind"], string> = {
	nothing: "hatched border-dashed border-waiting",
	guess: "hatched border-text",
	confirmed: "border-confirmed bg-confirmed text-surface",
	refused: "border-refused bg-refused text-surface",
	failed: "border-refused bg-refused text-surface",
};

/** Text on hatching needs a background to stay readable. */
const LABELS: Record<Bar["kind"], string> = {
	nothing: "bg-surface text-text",
	guess: "bg-surface text-text",
	confirmed: "",
	refused: "",
	failed: "",
};

const CENTRED = "absolute left-(--at) -translate-x-1/2 whitespace-nowrap";

/** Under this share of the axis, about 6 px on a phone, a bar would only be a smudge beside the next one. */
const VISIBLE = 0.02;

/** Whether a label fits its bar on the narrowest phone, 360 px wide. If not, the words below say it. */
const fits = (label: string, width: number) => width > 0.12 + 0.025 * label.length;

type PlacedProps = { at: number; width?: number; className: string; children?: ReactNode };

/** Something at its place on the axis, `at` and `width` going from 0 to 1. */
function Placed({ at, width = 0, className, children }: PlacedProps) {
	return (
		<span
			className={className}
			// React's type leaves out CSS variables, which it does set.
			style={{ "--at": `${at * 100}%`, "--width": `${width * 100}%` } as CSSProperties}
		>
			{children}
		</span>
	);
}

type TimelineProps = {
	events: LikeEvent[];
	/** The Next.js version of the Reference Trace, while the visitor hasn't pressed anything. */
	recordedOn?: string;
};

/** What each heart showed, and when the server answered, on one time axis. */
export function Timeline({ events, recordedOn }: TimelineProps) {
	const timeline = readTimeline(events);

	return (
		<Card runs="Measured in the browser">
			<Stack gap={6}>
				<Stack gap={2}>
					<Text size="heading">What happened, and when</Text>
					<Text>
						{recordedOn
							? `Recorded earlier, on Next.js ${recordedOn}. Press a heart to see your own times.`
							: "Your last press, measured in your browser."}
					</Text>
				</Stack>
				<Chart timeline={timeline} />
				<Stack gap={2}>
					{SIDES.map((side) => (
						<Text key={side}>
							<strong>{NAMES[side]}:</strong> {timeline.lanes[side].words}
						</Text>
					))}
				</Stack>
				<Text size="small" tone="quiet">
					{timeline.slowTimeLeftIn
						? "The request failed, so these times still include any wait added by Slow time."
						: "Times are shown at real speed: the wait added by Slow time is left out."}
				</Text>
			</Stack>
		</Card>
	);
}

/** The drawing. Hidden from screen readers: the words below it give the same times. */
function Chart({ timeline: { lanes, answers, ticks } }: { timeline: Drawing }) {
	return (
		<div aria-hidden className="relative isolate flex flex-col gap-3">
			{/* One row each, so that two answers close to each other don't write over one another. */}
			<div className="flex min-h-6 flex-col">
				{answers.map(({ at, label }) => (
					<AnswerLabel at={at} key={label} label={label} />
				))}
			</div>
			{SIDES.map((side) => (
				<div className="flex flex-col gap-1" key={side}>
					<span className="relative z-10 self-start bg-surface font-semibold text-sm">
						{NAMES[side]}
					</span>
					<div className="relative h-11 rounded-control bg-soft">
						{lanes[side].bars.map((bar) => (
							<LaneBar bar={bar} key={bar.kind} />
						))}
					</div>
				</div>
			))}
			{answers.map(({ at, label }) => (
				<Placed at={at} className="absolute top-6 bottom-6 left-(--at) w-0.5 bg-text" key={label} />
			))}
			<div className="relative h-6 border-line border-t-2 text-quiet text-sm tabular-nums">
				{ticks.map(({ at, label }) => (
					<Placed at={at} className={at > 0 ? CENTRED : "absolute left-(--at)"} key={label}>
						{label}
					</Placed>
				))}
			</div>
		</div>
	);
}

/** Over the lines of the other answers. Written above its own line, or beside it when the line is too close to an edge. */
function AnswerLabel({ at, label }: { at: number; label: string }) {
	return (
		<span className="relative z-10 h-6 font-semibold text-sm tabular-nums">
			<Placed
				at={at}
				className={
					at > 0.3 ? `${CENTRED} bg-surface` : "absolute left-(--at) whitespace-nowrap bg-surface"
				}
			>
				{label}
			</Placed>
		</span>
	);
}

function LaneBar({ bar: { kind, label, liked, from, to } }: { bar: Bar }) {
	const width = to - from;

	if (width < VISIBLE) {
		return null;
	}

	return (
		<Placed
			at={from}
			className={`absolute inset-y-0 left-(--at) flex w-(--width) items-center overflow-hidden rounded-control border-2 px-1 md:px-2 ${BARS[kind]}`}
			width={width}
		>
			{fits(label, width) && (
				<span
					className={`flex items-center gap-1 whitespace-nowrap rounded-control px-1 font-semibold text-sm ${LABELS[kind]}`}
				>
					<HeartShape
						className={
							liked
								? "size-4 shrink-0 fill-current stroke-2 stroke-current"
								: "size-4 shrink-0 fill-none stroke-2 stroke-current"
						}
					/>
					{label}
				</span>
			)}
		</Placed>
	);
}
