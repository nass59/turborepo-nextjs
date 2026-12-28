import { NoteRow } from "./note-row";
import type { ListProps } from "./rows";

/** The key is the row's place in the list. */
export function List({ rows }: ListProps) {
	"use no memo";

	return rows.map((row, index) => <NoteRow key={index} name={row.name} />);
}
