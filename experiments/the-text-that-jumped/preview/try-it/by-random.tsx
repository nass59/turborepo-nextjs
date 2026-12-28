import { NoteRow } from "./note-row";
import type { ListProps } from "./rows";

/** The key is a new number each time the list renders. */
export function List({ rows }: ListProps) {
	"use no memo";

	return rows.map((row) => <NoteRow key={Math.random()} name={row.name} />);
}
