import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import type { HandsOnPageProps } from "@workspace/trace";
import { NoteLab } from "./note-lab";
import { boxEvents } from "./try-it/events";

export default function Page({ experiment, trace, testedOn }: HandsOnPageProps) {
	if (!trace || !testedOn.next) {
		throw new Error("The timeline needs a Reference Trace: run `record`");
	}

	return (
		<div className="mx-auto w-full max-w-4xl px-4 py-6 md:py-8">
			<Stack gap={8}>
				<Stack gap={4}>
					<Text size="small" tone="quiet">
						{experiment.topic}
					</Text>
					<Text size="title">{experiment.title}</Text>
					<Text size="lead">{experiment.intro}</Text>
					<Stack gap={2}>
						<Text>You will learn how React decides which row keeps what you typed.</Text>
						{/* Next.js brings its own React, so the version in package.json is not the one that runs. */}
						<Text size="small" tone="quiet">
							About 2 minutes. Tested on Next.js {testedOn.next} and the React it includes.
						</Text>
					</Stack>
				</Stack>
				<NoteLab recorded={{ trace: boxEvents(trace.events), on: testedOn.next }} />
			</Stack>
		</div>
	);
}
