"use client";

import { ActionButton } from "@workspace/design-system/components/action-button";
import { Card } from "@workspace/design-system/components/card";
import { CodeLines } from "@workspace/design-system/components/code-lines";
import {
	type Choice,
	Question,
	Reply,
	Verdict,
} from "@workspace/design-system/components/question";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import {
	type Progress,
	setTested,
	showSolution,
	START,
	startAgain,
} from "@workspace/design-system/lib/challenge";
import { CHALLENGE } from "@workspace/design-system/lib/page-ids";
import { type ReactNode, useId, useState } from "react";

/** Where the visitor is, and what moves them on. `right`: the change that repairs the broken thing. */
export function useChallenge<Id extends string>(right: Id) {
	const [progress, setProgress] = useState<Progress<Id>>(START);
	const { attempt } = progress;

	return {
		...progress,
		isRight: progress.repair === right,
		startAgain: (repair: Id | null) => setProgress((latest) => startAgain(latest, repair)),
		showSolution: () => setProgress((latest) => showSolution(latest, right)),
		/** Whether the visitor has seen what the change does. It only counts for the attempt it was read in. */
		setTested: (tested: boolean) =>
			setProgress((latest) => setTested(latest, { attempt, tested, right })),
	};
}

/** What the visitor saw, and why. */
type Outcome = { code: string; verdict: string; why: string };

/** One change to try, with the code it gives. */
export type Repair<Id extends string = string> = Choice<Id> & Outcome;

type ChallengeProps<Id extends string> = {
	challenge: ReturnType<typeof useChallenge<Id>>;
	title: string;
	/** What is wrong, and what to do. */
	task: string;
	/** The broken thing, with the visitor's change in it. */
	children: ReactNode;
	/** What it is doing now, or what to do with it. */
	note: ReactNode;
	question: string;
	broken: Outcome;
	repairs: readonly Repair<Id>[];
	/** What the code is, such as "What a press runs". */
	codeTitle: string;
	hint: ReactNode;
	/** Rendered once the thing is repaired or the solution shown: the site then records it as Finished. */
	finished: ReactNode;
	/** Where the broken thing runs, such as "In your browser": X-ray shows it. */
	runs: string;
};

/** CONTEXT.md: Challenge. */
export function Challenge<Id extends string>(props: ChallengeProps<Id>) {
	const { challenge, title, task, children, note, question, broken, repairs } = props;
	const { codeTitle, hint, finished, runs } = props;
	const chosen = repairs.find((repair) => repair.id === challenge.repair);

	return (
		<div className="scroll-mt-6" id={CHALLENGE}>
			<Card runs={runs}>
				<Stack gap={6}>
					<Stack gap={2}>
						<Text size="heading">{title}</Text>
						<Text>{task}</Text>
					</Stack>
					<div className="grid gap-6 md:grid-cols-2">
						<Stack>
							{children}
							<Reply room="long">
								<Stack gap={2}>
									{note}
									<Result challenge={challenge} outcome={chosen ?? broken} />
								</Stack>
							</Reply>
						</Stack>
						<Stack>
							<Question
								choices={repairs}
								chosen={challenge.repair}
								onChoose={challenge.startAgain}
								question={question}
							/>
						</Stack>
					</div>
					<Stack gap={2}>
						<Text as="h3">
							<strong>
								{codeTitle}
								{chosen && ", with your change"}
							</strong>
						</Text>
						<CodeLines changedFrom={broken.code} code={(chosen ?? broken).code} />
					</Stack>
					<Help onShowSolution={challenge.showSolution}>{hint}</Help>
				</Stack>
			</Card>
			{challenge.isFinished && finished}
		</div>
	);
}

type ResultProps = {
	challenge: Pick<ReturnType<typeof useChallenge>, "tested" | "solutionShown" | "isRight">;
	outcome: Outcome;
};

/** What the test showed, and why. The solution explains itself before it is tested. */
function Result({ challenge, outcome }: ResultProps) {
	const { tested, solutionShown, isRight } = challenge;

	if (tested) {
		return <Verdict verdict={outcome.verdict}>{outcome.why}</Verdict>;
	}

	return solutionShown && isRight && <Verdict verdict="The solution:">{outcome.why}</Verdict>;
}

function Help({ onShowSolution, children }: { onShowSolution: () => void; children: ReactNode }) {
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
				<Text>{children}</Text>
			</div>
		</Stack>
	);
}
