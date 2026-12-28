import { Challenge, useChallenge } from "@workspace/design-system/components/challenge";
import { Text } from "@workspace/design-system/components/text";
import { add as addByUpdate } from "./by-update";
import byUpdate from "./by-update.ts?raw";
import { add as addByValue } from "./by-value";
import byValue from "./by-value.ts?raw";
import { Counter } from "./counter";
import { add as addInALoop } from "./in-a-loop";
import inALoop from "./in-a-loop.ts?raw";

const BROKEN = { code: byValue, verdict: "It added 1.", why: "How can both lines count?" };

const REPAIRS = [
	{
		id: "loop",
		text: "Add in a loop",
		code: inALoop,
		verdict: "Not repaired: it added 1.",
		why: "Each turn starts from the same count.",
	},
	{
		id: "update",
		text: "Add to the latest count",
		code: byUpdate,
		verdict: "Repaired: it added 2.",
		why: "Each line starts from what the one before it gave.",
	},
] as const;

const ADD = { loop: addInALoop, update: addByUpdate };

export function Repair() {
	const challenge = useChallenge<keyof typeof ADD>("update");
	const { attempt, repair, tested, setTested } = challenge;

	return (
		<Challenge
			broken={BROKEN}
			challenge={challenge}
			codeTitle="What a press runs"
			finished={<Text>The site records it as Finished.</Text>}
			hint="What is the count when the second line runs?"
			note={!tested && <Text tone="quiet">Press the button.</Text>}
			question="What would you change?"
			repairs={REPAIRS}
			runs="In your browser"
			task="It must add 2, and it adds 1. Choose a change, then press again."
			title="Can you repair this button?"
		>
			<Counter
				add={repair ? ADD[repair] : addByValue}
				key={attempt}
				name="Add two"
				onPress={() => setTested(true)}
			/>
		</Challenge>
	);
}
