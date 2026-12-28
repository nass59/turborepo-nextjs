"use client";

import { Card } from "@workspace/design-system/components/card";
import { ChoiceButton, ChoiceGroup } from "@workspace/design-system/components/choice-button";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { type ReactNode, useId, useState } from "react";
import { ActionButton } from "../action-button";
import { CodeLines } from "../code/code-lines";
import { compare } from "../code/compare";
import { List as ById } from "../try-it/by-id";
import { List as ByIndex } from "../try-it/by-index";
import { List as ByRandom } from "../try-it/by-random";
import { FIRST_ROWS } from "../try-it/rows";
import { useTypedNote } from "../try-it/use-typed-note";
import { List as ByIndexAndName } from "./by-index-and-name";
import { BROKEN_CODE, REPAIRS, type RepairId, RIGHT, repairOf } from "./repairs";

const LISTS = { random: ByRandom, "index-and-name": ByIndexAndName, id: ById };

const BRUNOS_NOTE = "Lent me a book";
const WITHOUT_ADA = FIRST_ROWS.filter(({ name }) => name !== "Ada");

type Test = {
	/** Counts the fresh lists: each choice starts with a new one, with Ada and the note in place. */
	attempt: number;
	repair: RepairId | null;
	/** Ada was removed, so the visitor sees what the key does. */
	tested: boolean;
};

type ChallengeProps = {
	id: string;
	/** Rendered once the list is repaired or the solution shown: the site then records it as Finished. */
	finished: ReactNode;
};

/** CONTEXT.md: Challenge. A list where a note goes to someone else when a row is removed, and three keys to try. */
export function Challenge({ id, finished }: ChallengeProps) {
	const [test, setTest] = useState<Test>({ attempt: 0, repair: null, tested: false });
	const [isFinished, setFinished] = useState(false);
	const [solutionShown, setSolutionShown] = useState(false);
	const { attempt, repair, tested } = test;
	const list = useTypedNote("Bruno", BRUNOS_NOTE, attempt);
	const question = useId();
	const List = repair ? LISTS[repair] : ByIndex;

	const startAgain = (chosen: RepairId | null) =>
		setTest((last) => ({ attempt: last.attempt + 1, repair: chosen, tested: false }));

	function removeAda() {
		setTest((last) => ({ ...last, tested: true }));

		if (repair === RIGHT) {
			setFinished(true);
		}
	}

	function showSolution() {
		startAgain(RIGHT);
		setSolutionShown(true);
		setFinished(true);
	}

	return (
		<div className="scroll-mt-6" id={id}>
			<Card runs="In your browser">
				<Stack gap={6}>
					<Stack gap={2}>
						<Text size="heading">Can you repair this list?</Text>
						<Text>
							Bruno lent you a book. Remove Ada, and the note says that someone else did. Then
							choose another key, and remove Ada again.
						</Text>
					</Stack>
					<div className="grid gap-6 md:grid-cols-2">
						<Stack>
							<Stack row>
								<ActionButton aria-disabled={tested} onClick={() => !tested && removeAda()}>
									Remove Ada
								</ActionButton>
								<ActionButton onClick={() => startAgain(repair)} quiet>
									Put Ada back
								</ActionButton>
							</Stack>
							{/* Room for three rows, so that nothing below moves when one leaves. */}
							<ul className="flex min-h-40 flex-col gap-2" key={attempt} ref={list}>
								<List rows={tested ? WITHOUT_ADA : FIRST_ROWS} />
							</ul>
							{/* Room for the longest verdict, so that the keys to choose from don't move on a phone. */}
							<div className="min-h-32" role="status">
								<Verdict repair={repair} solutionShown={solutionShown} tested={tested} />
							</div>
						</Stack>
						<Stack>
							<Text as="h3" id={question}>
								<strong>Which key would you use?</strong>
							</Text>
							<ChoiceGroup
								aria-labelledby={question}
								// as: the choices below only hold these values.
								onValueChange={(value) => startAgain(value as RepairId)}
								value={repair}
							>
								{REPAIRS.map(({ id: value, text }) => (
									<ChoiceButton key={value} value={value}>
										{text}
									</ChoiceButton>
								))}
							</ChoiceGroup>
						</Stack>
					</div>
					<ListCode repair={repair} />
					<Help onShowSolution={showSolution} />
				</Stack>
			</Card>
			{isFinished && finished}
		</div>
	);
}

type VerdictProps = { repair: RepairId | null; tested: boolean; solutionShown: boolean };

/** What removing Ada showed, and why. The solution explains itself before it is tested. */
function Verdict({ repair, tested, solutionShown }: VerdictProps) {
	const chosen = repairOf(repair);

	if (!tested && solutionShown && chosen?.id === RIGHT) {
		return (
			<Text>
				<strong>The solution:</strong> {chosen.why} Remove Ada to see it.
			</Text>
		);
	}

	if (!tested) {
		return <Text tone="quiet">The note is beside Bruno. Remove Ada to test the key.</Text>;
	}

	if (!chosen) {
		return (
			<Text>
				<strong>The note is beside Chloé now.</strong> Which key keeps it beside Bruno?
			</Text>
		);
	}

	return (
		<Text>
			<strong>{chosen.verdict}</strong> {chosen.why}
		</Text>
	);
}

/** The code the list runs now, with what the visitor's choice changed in it. */
function ListCode({ repair }: { repair: RepairId | null }) {
	const code = repairOf(repair)?.code ?? BROKEN_CODE;

	return (
		<Stack gap={2}>
			<Text as="h3">
				<strong>What draws the list{repair && ", with your change"}</strong>
			</Text>
			<CodeLines lines={compare(BROKEN_CODE, code)} />
		</Stack>
	);
}

function Help({ onShowSolution }: { onShowSolution: () => void }) {
	const [hintShown, setHintShown] = useState(false);
	const hint = useId();

	return (
		<Stack>
			<Stack row>
				<ActionButton
					aria-controls={hint}
					aria-expanded={hintShown}
					onClick={() => setHintShown(!hintShown)}
					quiet
				>
					Hint
				</ActionButton>
				<ActionButton onClick={onShowSolution} quiet>
					Show the solution
				</ActionButton>
			</Stack>
			<div hidden={!hintShown} id={hint}>
				<Text>What is the key of Bruno’s row before Ada leaves, and what is it after?</Text>
			</div>
		</Stack>
	);
}
