import type { CSSProperties } from "react";
import type { ComparedLine } from "./compare";

/** Code, line by line, the new lines marked. A long line wraps, so that a phone never scrolls sideways. */
export function CodeLines({ lines }: { lines: ComparedLine[] }) {
	return (
		<pre>
			<code className="block rounded-none bg-transparent p-0 font-mono text-sm leading-normal">
				{lines.map((line, i) => (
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
