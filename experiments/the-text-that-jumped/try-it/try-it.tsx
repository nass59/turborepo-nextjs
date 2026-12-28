"use client";

import { ActionButton } from "@workspace/design-system/components/action-button";
import { Card } from "@workspace/design-system/components/card";
import { ChoiceButton, ChoiceGroup } from "@workspace/design-system/components/choice-button";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { type Ref, useImperativeHandle, useState } from "react";
import { flushSync } from "react-dom";
import { List as ById } from "./by-id";
import { List as ByIndex } from "./by-index";
import { List as ByRandom } from "./by-random";
import { type Box, KEY_NAMES, KEYS, type KeyChoice } from "./events";
import type { Recorder } from "./recorder";
import { addOnTop, FIRST_ROWS, MAX_ROWS, type Row } from "./rows";
import { useTypedNote } from "./use-typed-note";

const LISTS = { index: ByIndex, random: ByRandom, id: ById };

export const ADAS_NOTE = "Owes me 5 €";

/** `version` goes up each time the list is put back, so React builds it again from nothing. */
type ListState = { version: number; choice: KeyChoice; rows: Row[] };

/** The boxes of the list, from top to bottom, as the page shows them now. */
const boxesIn = (list: HTMLElement | null): Box[] =>
	Array.from(list?.querySelectorAll("input") ?? [], (input) => ({
		node: input,
		name: input.name,
		note: input.value,
	}));

export type TryItHandle = {
	/** Puts the list back, with this key. */
	choose: (key: KeyChoice) => void;
	/** Puts the list back with this key, then adds a row on top. */
	addWith: (key: KeyChoice) => void;
};

type TryItProps = { recorder: Recorder; ref?: Ref<TryItHandle> };

/**
 * The list of notes, the button that adds a row, and the choice of the key. Its state is the only thing that renders
 * the list again: with random keys, any other render would lose the notes too.
 */
export function TryIt({ recorder, ref }: TryItProps) {
	const [{ version, choice, rows }, setState] = useState<ListState>({
		version: 0,
		choice: "index",
		rows: FIRST_ROWS,
	});
	const list = useTypedNote("Ada", ADAS_NOTE, version);
	const List = LISTS[choice];
	const full = rows.length === MAX_ROWS;

	function add(key: KeyChoice) {
		recorder.press(
			key,
			() => boxesIn(list.current),
			// At once: the recorder reads the page before and after React changes it.
			() => flushSync(() => setState((state) => ({ ...state, rows: addOnTop(state.rows) }))),
		);
	}

	function putBack(next: KeyChoice) {
		setState((state) => ({ version: state.version + 1, choice: next, rows: FIRST_ROWS }));
		recorder.forget(next);
	}

	useImperativeHandle(ref, () => ({
		choose: putBack,
		addWith(key) {
			// At once: the press must be measured on the list that was put back, with its note.
			flushSync(() => putBack(key));
			add(key);
		},
	}));

	return (
		<div className="grid items-start gap-6 md:grid-cols-5">
			<div className="md:col-span-3" data-thumbnail>
				<Card runs="In your browser">
					<Stack>
						<Text size="heading">Who owes me what</Text>
						<Stack row>
							<ActionButton disabled={full} onClick={() => add(choice)}>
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
							{KEY_NAMES[key]}
						</ChoiceButton>
					))}
				</ChoiceGroup>
			</Stack>
		</Card>
	);
}
