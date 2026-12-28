import { NoteRow } from "./note-row";
import type { ListProps } from "./rows";

/** The key is the id the row got when it was created. */
export function List({ rows }: ListProps) {
	"use no memo";

	return rows.map((row) => <NoteRow key={row.id} name={row.name} />);
}
