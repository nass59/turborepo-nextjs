import { Card } from "@workspace/design-system/components/card";
import { CodeLines } from "@workspace/design-system/components/code-lines";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import type { ReactNode } from "react";

type Both = { before: string; after: string };

type CompareFilesProps = {
	/** What a link to it leads to. */
	id: string;
	title: string;
	/** What the visitor needs to know to read the code. */
	children: ReactNode;
	/** What each file is called on the page. */
	names: Both;
	/** Where each file is: only its last part is shown. */
	files: Both;
	/** The text of each file. */
	code: Both;
	/** Where both files run, such as "In your browser": X-ray shows it. */
	runs: string;
};

/** Two files, side by side where there is room. The marked lines come from comparing them, so they can't go out of date. */
export function CompareFiles(props: CompareFilesProps) {
	const { id, title, children, names, files, code, runs } = props;

	return (
		<div className="scroll-mt-6" id={id}>
			<Stack gap={6}>
				<div className="mx-auto w-full max-w-4xl">
					<Stack gap={2}>
						<Text size="heading">{title}</Text>
						{children}
					</Stack>
				</div>
				<div className="grid gap-6 xl:grid-cols-2">
					<File name={names.before} path={files.before} runs={runs}>
						<CodeLines code={code.before} />
					</File>
					<File name={names.after} path={files.after} runs={runs}>
						<CodeLines changedFrom={code.before} code={code.after} />
					</File>
				</div>
			</Stack>
		</div>
	);
}

type FileProps = { name: string; path: string; runs: string; children: ReactNode };

function File({ name, path, runs, children }: FileProps) {
	return (
		<Card aria-label={`Code: ${name}`} runs={runs}>
			<Stack>
				<Stack gap={1}>
					<Text as="h3" size="heading">
						{name}
					</Text>
					<Text size="small" tone="quiet">
						{path.split("/").pop()}
					</Text>
				</Stack>
				{children}
			</Stack>
		</Card>
	);
}
