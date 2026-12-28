import { NoteRow } from "../try-it/note-row";
import type { ListProps } from "../try-it/rows";

/** The key is the row's place and its name: it still changes when the row changes place. */
export function List({ rows }: ListProps) {
	"use no memo";

	return rows.map((row, index) => <NoteRow key={`${index}-${row.name}`} name={row.name} />);
}
