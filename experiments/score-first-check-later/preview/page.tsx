import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import type { HandsOnPageProps } from "@workspace/trace";
import { TryIt } from "./try-it/try-it";

export default function Page({ experiment }: HandsOnPageProps) {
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
				<TryIt />
			</Stack>
		</div>
	);
}
