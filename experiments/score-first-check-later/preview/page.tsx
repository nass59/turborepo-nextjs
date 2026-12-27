import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import type { HandsOnPageProps } from "@workspace/trace";
import { LikeLab } from "./like-lab";
import { likeEvents } from "./try-it/events";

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
				</Stack>
				<LikeLab recorded={{ events: likeEvents(trace.events), on: testedOn.next }} />
			</Stack>
		</div>
	);
}
