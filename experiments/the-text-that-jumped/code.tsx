import { Code } from "@workspace/design-system/components/code";
import { CompareFiles } from "@workspace/design-system/components/compare-files";
import { Text } from "@workspace/design-system/components/text";
import type { HandsOnPageProps } from "@workspace/trace";
import { CODE } from "./parts";
import { KEY_NAMES } from "./try-it/events";

/** The code of two of the lists. */
export function ListFiles({ code, experiment }: Pick<HandsOnPageProps, "code" | "experiment">) {
	return (
		<CompareFiles
			code={code}
			files={experiment.code}
			id={CODE}
			names={{ before: KEY_NAMES.index, after: KEY_NAMES.id }}
			runs="In your browser"
			title="The code of the list"
		>
			<Text>
				These two files draw the list above, each with its own key. The lines with a + are new or
				changed.
			</Text>
			<Text>
				<Code>key</Code> tells React which row is which. <Code>index</Code> is the row’s place, so
				it changes when a row comes in above. <Code>row.id</Code> was given to the row once, and
				never changes.
			</Text>
			<Text size="small" tone="quiet">
				<Code>use no memo</Code> is for this page only: it asks React to draw the whole list at each
				press.
			</Text>
		</CompareFiles>
	);
}
