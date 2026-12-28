"use client";

import { ActionButton } from "@workspace/design-system/components/action-button";
import { Challenge as Frame, useChallenge } from "@workspace/design-system/components/challenge";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import type { ReactNode } from "react";
import { List as ById } from "../try-it/by-id";
import { List as ByIndex } from "../try-it/by-index";
import { List as ByRandom } from "../try-it/by-random";
import { FIRST_ROWS } from "../try-it/rows";
import { useTypedNote } from "../try-it/use-typed-note";
import { List as ByIndexAndName } from "./by-index-and-name";
import { BROKEN, REPAIRS, type RepairId, RIGHT } from "./repairs";

const LISTS = { random: ByRandom, "index-and-name": ByIndexAndName, id: ById };

const BRUNOS_NOTE = "Lent me a book";
const WITHOUT_ADA = FIRST_ROWS.filter(({ name }) => name !== "Ada");

type ChallengeProps = { id: string; finished: ReactNode };

/** A list where a note goes to someone else when a row is removed, and three keys to try. */
export function Challenge({ id, finished }: ChallengeProps) {
	const challenge = useChallenge<RepairId>(RIGHT);
	const { attempt, repair, tested, startAgain, setTested } = challenge;
	const list = useTypedNote("Bruno", BRUNOS_NOTE, attempt);
	const List = repair ? LISTS[repair] : ByIndex;

	return (
		<Frame
			broken={BROKEN}
			challenge={challenge}
			codeTitle="What draws the list"
			finished={finished}
			hint="What is the key of Bruno’s row before Ada leaves, and what is it after?"
			id={id}
			note={
				!tested && <Text tone="quiet">The note is beside Bruno. Remove Ada to test the key.</Text>
			}
			question="Which key would you use?"
			repairs={REPAIRS}
			runs="In your browser"
			task="Bruno lent you a book. Remove Ada, and the note says that someone else did. Then choose another key, and remove Ada again."
			title="Can you repair this list?"
		>
			<Stack row>
				<ActionButton disabled={tested} onClick={() => setTested(true)}>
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
		</Frame>
	);
}
