/** One row: a name, and a box for a note. React doesn't control the box: its text lives only in the page. */
export function NoteRow({ name }: { name: string }) {
	return (
		<li>
			<label className="flex items-center gap-3">
				<span className="w-16 shrink-0 font-semibold text-base">
					<span className="sr-only">Note for </span>
					{name}
				</span>
				<input
					autoComplete="off"
					className="min-h-11 w-full min-w-0 rounded-control border-2 border-quiet bg-surface px-3 text-base text-text outline-none outline-focus placeholder:text-quiet focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-solid"
					maxLength={40}
					name={name}
					placeholder="Type a note"
					type="text"
				/>
			</label>
		</li>
	);
}
