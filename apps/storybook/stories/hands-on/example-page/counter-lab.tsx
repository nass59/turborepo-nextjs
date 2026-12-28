import { Card } from "@workspace/design-system/components/card";
import { Code } from "@workspace/design-system/components/code";
import { Depth, DepthPart } from "@workspace/design-system/components/depth";
import { EventList } from "@workspace/design-system/components/event-list";
import { Prediction, usePrediction } from "@workspace/design-system/components/prediction";
import { Verdict } from "@workspace/design-system/components/question";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { UsingItWell } from "@workspace/design-system/components/using-it-well";
import { type ReactNode, useState } from "react";
import { add as addByUpdate } from "./by-update";
import { add as addByValue } from "./by-value";
import { Counter } from "./counter";
import { type CountEvent, ms, RECORDED, VOCABULARY } from "./events";
import { add as addThreeTimes } from "./three-times";

export const NAMES = { before: "Add to the count", after: "Add to the latest count" };

/** Try it, and every part that follows its presses. `children`: what comes between the Prediction and Depth. */
export function CounterLab({ children }: { children: ReactNode }) {
	const [events, setEvents] = useState<CountEvent[]>();

	return (
		<>
			<Stack gap={8} narrow>
				<Card runs="In your browser">
					<Stack>
						<Text size="heading">Add two</Text>
						<Counter add={addByValue} name={NAMES.before} onPress={setEvents} />
						<Counter add={addByUpdate} name={NAMES.after} onPress={setEvents} />
					</Stack>
				</Card>
				<Timeline events={events} />
				<EventList
					events={events ?? RECORDED}
					recorded={!events}
					time={({ t }) => ms(t)}
					vocabulary={VOCABULARY}
				/>
				<ThreeTimes />
			</Stack>
			{children}
			<Stack narrow>
				<Depth
					plainWords={
						<DepthPart title="The idea">
							<Text>Each press sees the count as it was when the page was drawn.</Text>
						</DepthPart>
					}
					underTheHood={
						<DepthPart title="Why it misses one">
							<Text>
								<Code>setCount(count + 1)</Code> starts from the count as it was when the page was
								drawn.
							</Text>
						</DepthPart>
					}
					usingItWell={<Cases />}
				/>
			</Stack>
		</>
	);
}

/** An Experiment draws its own: this one only says it in words. */
function Timeline({ events }: { events?: CountEvent[] }) {
	const [pressed, shown] = events ?? RECORDED;

	return (
		<Card runs="Measured in the browser">
			<Stack gap={2}>
				<Text size="heading">What happened, and when</Text>
				<Text>
					{events ? "Your last press" : "A press recorded earlier"}: the count went from{" "}
					{pressed?.data.count} to {shown?.data.count} in {ms(shown?.t ?? 0)}.
				</Text>
			</Stack>
		</Card>
	);
}

function ThreeTimes() {
	const [seen, setSeen] = useState(0);
	const prediction = usePrediction<"one" | "three">("one", seen);

	function watch() {
		prediction.ask();
		setSeen(seen + 1);
	}

	return (
		<Prediction
			action={<Counter add={addThreeTimes} name="Add three times" onPress={watch} />}
			guesses={[
				{ id: "one", text: "It goes up by 1" },
				{ id: "three", text: "It goes up by 3" },
			]}
			prediction={prediction}
			question="The first button now adds to the count three times. What does a press do?"
			title="What if it adds once more?"
		>
			{prediction.isAnswered && (
				<Verdict verdict={prediction.verdict}>
					It went up by 1. The three lines all start from the same count.
				</Verdict>
			)}
		</Prediction>
	);
}

function Cases() {
	const choices = { first: "Use the count", second: "Use the latest count" };

	return (
		<UsingItWell
			cases={[
				{
					text: "A button that puts the count back to 0",
					choices,
					best: "first",
					otherwise: "It works, but it isn’t needed.",
					why: "The new count doesn’t depend on the old one.",
				},
				{
					text: "A timer that adds 1 every second",
					choices,
					best: "second",
					otherwise: "It would stop at 1.",
					why: "The timer keeps the count it saw when it started.",
				},
			]}
			question="Which one would you use?"
		>
			use the latest count when the new one depends on it.
		</UsingItWell>
	);
}
