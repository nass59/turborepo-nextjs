"use client";

import { Card } from "@workspace/design-system/components/card";
import { ChoiceButton, ChoiceGroup } from "@workspace/design-system/components/choice-button";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ActionButton } from "../action-button";
import { List as ById } from "./by-id";
import { List as ByIndex } from "./by-index";
import { List as ByRandom } from "./by-random";
import { type Box, KEYS, type KeyChoice } from "./events";
import type { Recorder } from "./recorder";
import { addOnTop, FIRST_ROWS, MAX_ROWS, type Row } from "./rows";

const LISTS = { index: ByIndex, random: ByRandom, id: ById };

const CHOICES: Record<KeyChoice, string> = {
	index: "The index",
	random: "A random number",
	id: "The row's id",
};

const ADAS_NOTE = "Owes me 5 €";

/** `version` goes up each time the list is put back, so React builds it again from nothing. */
type ListState = { version: number; choice: KeyChoice; rows: Row[] };

/** The boxes of the list, from top to bottom, as the page shows them now. */
const boxesIn = (list: HTMLElement | null): Box[] =>
	Array.from(list?.querySelectorAll("input") ?? [], (input) => ({
		node: input,
		name: input.name,
		note: input.value,
	}));

/**
 * The list of notes, the button that adds a row, and the choice of the key. Its state is the only thing that renders
 * the list again: with random keys, any other render would lose the notes too.
 */
export function TryIt({ recorder }: { recorder: Recorder }) {
	const [{ version, choice, rows }, setState] = useState<ListState>({
		version: 0,
		choice: "index",
		rows: FIRST_ROWS,
	});
	const list = useRef<HTMLUListElement>(null);
	const notedVersion = useRef<number>(undefined);
	const List = LISTS[choice];
	const full = rows.length === MAX_ROWS;

	// Typed in once, as a visitor would. As a `defaultValue`, it would come back in each box React creates for Ada.
	useLayoutEffect(() => {
		const adasBox = list.current?.querySelector("input");

		// Next.js runs the Effects of a page again when the visitor comes back to it: the note may have moved since.
		if (adasBox && notedVersion.current !== version) {
			adasBox.value = ADAS_NOTE;
			notedVersion.current = version;
		}
	}, [version]);

	function add() {
		if (full) {
			return;
		}

		recorder.press(
			choice,
			() => boxesIn(list.current),
			// At once: the recorder reads the page before and after React changes it.
			() => flushSync(() => setState((state) => ({ ...state, rows: addOnTop(state.rows) }))),
		);
	}

	function putBack(next: KeyChoice) {
		setState((state) => ({ version: state.version + 1, choice: next, rows: FIRST_ROWS }));
		recorder.forget();
	}

	return (
		<div className="grid items-start gap-6 md:grid-cols-5">
			<div className="md:col-span-3" data-thumbnail>
				<Card runs="In your browser">
					<Stack>
						<Text size="heading">Who owes me what</Text>
						<Stack row>
							<ActionButton aria-disabled={full} onClick={add}>
								Add a row on top
							</ActionButton>
							<ActionButton onClick={() => putBack(choice)} quiet>
								Put the list back
							</ActionButton>
						</Stack>
						<div role="status">
							<Text size="small" tone="quiet">
								{rows.length} rows{full && ". The list is full: put it back to start again"}.
							</Text>
						</div>
						<ul className="flex flex-col gap-2" key={version} ref={list}>
							<List rows={rows} />
						</ul>
					</Stack>
				</Card>
			</div>
			<div className="md:col-span-2">
				<KeyPicker choice={choice} onChoose={putBack} />
			</div>
		</div>
	);
}

type KeyPickerProps = { choice: KeyChoice; onChoose: (choice: KeyChoice) => void };

function KeyPicker({ choice, onChoose }: KeyPickerProps) {
	function choose(value: string) {
		const next = KEYS.find((key) => key === value);

		if (next) {
			onChoose(next);
		}
	}

	return (
		<Card runs="In your browser">
			<Stack>
				<Text id="key-choice" size="heading">
					How does React recognise a row?
				</Text>
				<Text>
					By its key, which you choose here. The index is the row's place in the list. Another
					choice puts the list back.
				</Text>
				<ChoiceGroup aria-labelledby="key-choice" onValueChange={choose} value={choice}>
					{KEYS.map((key) => (
						<ChoiceButton key={key} value={key}>
							{CHOICES[key]}
						</ChoiceButton>
					))}
				</ChoiceGroup>
			</Stack>
		</Card>
	);
}
