/** What the broken list draws, as its file has it: a test compares them. */
export const BROKEN_CODE = "rows.map((row, index) => <NoteRow key={index} name={row.name} />);";

type Repair = {
	id: string;
	text: string;
	/** What the list draws, as its file has it: a test compares them. */
	code: string;
	/** What the visitor saw, and why. */
	verdict: string;
	why: string;
};

/** The keys the visitor can try on the broken list. */
export const REPAIRS = [
	{
		id: "random",
		text: "A random number",
		code: "rows.map((row) => <NoteRow key={Math.random()} name={row.name} />);",
		verdict: "Not repaired: the note is gone.",
		why: "Every row got a new number, so React removed every box and created empty ones.",
	},
	{
		id: "index-and-name",
		text: "The index and the name together",
		code: "rows.map((row, index) => <NoteRow key={`${index}-${row.name}`} name={row.name} />);",
		verdict: "Not repaired: the note is gone.",
		why: "Bruno’s row went from second to first, so its key changed. React took it for a new row, with an empty box.",
	},
	{
		id: "id",
		text: "The row’s id",
		code: "rows.map((row) => <NoteRow key={row.id} name={row.name} />);",
		verdict: "Repaired: the note is still beside Bruno.",
		why: "The id belongs to the row, wherever it is. When Ada leaves, React removes only that box.",
	},
] as const satisfies readonly Repair[];

export type RepairId = (typeof REPAIRS)[number]["id"];

export const RIGHT: RepairId = "id";

export const repairOf = (id: RepairId | null) => REPAIRS.find((repair) => repair.id === id);
