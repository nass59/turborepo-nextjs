import { type ComparedLine, compare } from "@workspace/design-system/lib/compare";
import type { CSSProperties } from "react";

type CodeLinesProps = {
	code: string;
	/** The code as it was: the lines it doesn't have are marked as new. Without it, no line is. */
	changedFrom?: string;
};

/** Code, line by line. A long line wraps, so that a phone never scrolls sideways. */
export function CodeLines({ code, changedFrom = code }: CodeLinesProps) {
	return (
		<pre>
			<code className="block rounded-none bg-transparent p-0 font-mono text-sm leading-normal">
				{compare(changedFrom, code).map((line, i) => (
					// A line has no state, so its place is enough to name it.
					<Line {...line} key={i} />
				))}
			</code>
		</pre>
	);
}

function Line({ text, isNew }: ComparedLine) {
	const Element = isNew ? "ins" : "span";
	// Two spaces for a tab. What doesn't fit on a line goes on below, a little further right.
	const indent = "  ".repeat(text.length - text.trimStart().length);

	return (
		<Element
			className={
				isNew
					? "flex border-text border-l-4 bg-soft pr-2 text-text no-underline"
					: "flex border-transparent border-l-4 pr-2 text-quiet"
			}
		>
			<span className="w-6 shrink-0 select-none text-center">{isNew && "+"}</span>
			{/* The line break gives an empty line its height, and stays when the code is copied. */}
			<span
				className="min-w-0 whitespace-pre-wrap wrap-anywhere pl-(--wrapped) -indent-(--wrapped)"
				// React's type leaves out CSS variables, which it does set.
				style={{ "--wrapped": `${indent.length + 2}ch` } as CSSProperties}
			>
				{`${indent}${text.trimStart()}\n`}
			</span>
		</Element>
	);
}
