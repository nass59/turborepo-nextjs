import { Card } from "@workspace/design-system/components/card";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import type { CodeComparison } from "@workspace/trace";
import { Code } from "../inline-code";
import { KEY_NAMES } from "../try-it/events";
import { CodeLines } from "./code-lines";
import { type ComparedLine, compare } from "./compare";

type ComparisonProps = {
	id: string;
	/** The text of both files, and where each one is. */
	code: CodeComparison;
	files: CodeComparison;
};

/** The code of two of the lists. The marked lines come from comparing the two files, so they can't go out of date. */
export function Comparison({ id, code, files }: ComparisonProps) {
	return (
		<div className="scroll-mt-6" id={id}>
			<Stack gap={6}>
				<div className="mx-auto w-full max-w-4xl">
					<Stack gap={2}>
						<Text size="heading">The code of the list</Text>
						<Text>
							These two files draw the list above, each with its own key. The lines with a + are new
							or changed.
						</Text>
						<Text>
							<Code>key</Code> tells React which row is which. <Code>index</Code> is the row’s
							place, so it changes when a row comes in above. <Code>row.id</Code> was given to the
							row once, and never changes.
						</Text>
						<Text size="small" tone="quiet">
							<Code>use no memo</Code> is for this page only: it asks React to draw the whole list
							at each press.
						</Text>
					</Stack>
				</div>
				<div className="grid gap-6 xl:grid-cols-2">
					<File
						lines={compare(code.before, code.before)}
						name={KEY_NAMES.index}
						path={files.before}
					/>
					<File lines={compare(code.before, code.after)} name={KEY_NAMES.id} path={files.after} />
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
