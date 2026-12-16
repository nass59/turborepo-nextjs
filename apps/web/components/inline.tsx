/** Renders `code` spans written between backticks in Experiment text. */
export const Inline = ({ text }: { text: string }) =>
	text.split(/`([^`]+)`/).map((part, i) =>
		i % 2 ? (
			<code className="rounded bg-muted px-1 font-mono text-[0.9em]" key={part + i}>
				{part}
			</code>
		) : (
			part
		),
	);
