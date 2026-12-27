import { Card } from "@workspace/design-system/components/card";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import type { CodeComparison } from "@workspace/trace";
import type { CSSProperties, ReactNode } from "react";
import { NAMES } from "../try-it/events";
import { type ComparedLine, compare } from "./compare";

type ComparisonProps = {
	id: string;
	/** The text of both files, and where each one is. */
	code: CodeComparison;
	files: CodeComparison;
};

/** The code of both hearts. The marked lines come from comparing the two files, so they can't go out of date. */
export function Comparison({ id, code, files }: ComparisonProps) {
	return (
		<div className="scroll-mt-6" id={id}>
			<Stack gap={6}>
				<div className="mx-auto w-full max-w-4xl">
					<Stack gap={2}>
						<Text size="heading">The code of both hearts</Text>
						<Text>
							These two files run the hearts above, and <Code>save</Code> asks the server. The lines
							with a + are new or changed.
						</Text>
						<Text>
							<Code>useOptimistic</Code> is the part of React that holds the guess.{" "}
							<Code>showGuess</Code> changes the heart at once. When the work inside{" "}
							<Code>startTransition</Code> ends, React drops the guess and shows <Code>liked</Code>{" "}
							again. So after a yes, the code must also change <Code>liked</Code>.
						</Text>
					</Stack>
				</div>
				<div className="grid gap-6 xl:grid-cols-2">
					<File lines={compare(code.before, code.before)} name={NAMES.waits} path={files.before} />
					<File lines={compare(code.before, code.after)} name={NAMES.guesses} path={files.after} />
				</div>
			</Stack>
		</div>
	);
}

function Code({ children }: { children: ReactNode }) {
	return <code className="rounded-control bg-soft px-1 font-mono text-sm">{children}</code>;
}

/** One file, line by line. A long line wraps, so that a phone never scrolls sideways. */
function File({ name, path, lines }: { name: string; path: string; lines: ComparedLine[] }) {
	return (
		<Card aria-label={`Code: ${name}`} runs="In your browser">
			<Stack>
				<Stack gap={1}>
					<Text as="h3" size="heading">
						{name}
					</Text>
					<Text size="small" tone="quiet">
						{path.split("/").pop()}
					</Text>
				</Stack>
				<pre>
					<code className="block rounded-none bg-transparent p-0 font-mono text-sm leading-normal">
						{lines.map((line, i) => (
							// The lines of a file never change place while the page is open.
							<Line {...line} key={i} />
						))}
					</code>
				</pre>
			</Stack>
		</Card>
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
