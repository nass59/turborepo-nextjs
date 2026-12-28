import { Code } from "@workspace/design-system/components/code";
import { CompareFiles } from "@workspace/design-system/components/compare-files";
import { Text } from "@workspace/design-system/components/text";
import type { HandsOnPageProps } from "@workspace/trace";
import { CODE } from "./parts";
import { NAMES } from "./try-it/events";

/** The code of both hearts. */
export function HeartFiles({ code, experiment }: Pick<HandsOnPageProps, "code" | "experiment">) {
	return (
		<CompareFiles
			code={code}
			files={experiment.code}
			id={CODE}
			names={{ before: NAMES.waits, after: NAMES.guesses }}
			runs="In your browser"
			title="The code of both hearts"
		>
			<Text>
				These two files run the hearts above, and <Code>save</Code> asks the server. The lines with
				a + are new or changed.
			</Text>
			<Text>
				<Code>useOptimistic</Code> is the part of React that holds the guess. <Code>showGuess</Code>{" "}
				changes the heart at once. When the work inside <Code>startTransition</Code> ends, React
				drops the guess and shows <Code>liked</Code> again. So after a yes, the code must also
				change <Code>liked</Code>.
			</Text>
		</CompareFiles>
	);
}
