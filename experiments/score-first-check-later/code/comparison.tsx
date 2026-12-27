import { Card } from "@workspace/design-system/components/card";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import type { CodeComparison } from "@workspace/trace";
import { Code } from "../inline-code";
import { NAMES } from "../try-it/events";
import { CodeLines } from "./code-lines";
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

/** One file, line by line. */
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
				<CodeLines lines={lines} />
			</Stack>
		</Card>
	);
}
