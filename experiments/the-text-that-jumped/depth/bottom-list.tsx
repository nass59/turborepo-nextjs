"use client";

import { ActionButton } from "@workspace/design-system/components/action-button";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { useState } from "react";
import { List } from "../try-it/by-index";
import { addAtBottom, FIRST_ROWS, MAX_ROWS } from "../try-it/rows";
import { ADAS_NOTE } from "../try-it/try-it";
import { useTypedNote } from "../try-it/use-typed-note";

/** A list of its own, keyed by the index, where a new row changes the place of no other. */
export function BottomList() {
	const [rows, setRows] = useState(FIRST_ROWS);
	const list = useTypedNote("Ada", ADAS_NOTE, 0);
	const isFull = rows.length === MAX_ROWS;

	return (
		<Stack>
			<Stack row>
				<ActionButton disabled={isFull} onClick={() => setRows(addAtBottom)}>
					Add a row at the bottom
				</ActionButton>
			</Stack>
			<div role="status">
				<Text size="small" tone="quiet">
					{rows.length} rows{isFull && ", and the list is full"}.
					{rows !== FIRST_ROWS &&
						" The others kept their place, so each note is still beside its name."}
				</Text>
			</div>
			<ul className="flex max-w-lg flex-col gap-2" ref={list}>
				<List rows={rows} />
			</ul>
		</Stack>
	);
}
