import { Card } from "@workspace/design-system/components/card";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import type { HandsOnPageProps } from "@workspace/trace";
import { Comparison } from "./code/comparison";
import { JumpLink } from "./jump-link";
import { LikeLab } from "./like-lab";
import { likeEvents } from "./try-it/events";

const CODE = "code";
const UNDER_THE_HOOD = "under-the-hood";
const CHALLENGE = "challenge";

export default function Page({ experiment, trace, code, testedOn }: HandsOnPageProps) {
	if (!trace || !testedOn.next) {
		throw new Error("The timeline needs a Reference Trace: run `record`");
	}

	return (
		<div className="mx-auto w-full max-w-7xl px-4 py-6 md:py-8">
			<Stack gap={8}>
				<div className="mx-auto w-full max-w-4xl">
					<Stack gap={8}>
						<Stack gap={4}>
							<Text size="small" tone="quiet">
								{experiment.topic}
							</Text>
							<Text size="title">{experiment.title}</Text>
							<Text size="lead">{experiment.intro}</Text>
							<BeforeStarting next={testedOn.next} />
						</Stack>
						<LikeLab recorded={{ events: likeEvents(trace.events), on: testedOn.next }} />
					</Stack>
				</div>
				<Comparison code={code} files={experiment.code} id={CODE} />
				<div className="mx-auto w-full max-w-4xl">
					<Stack gap={8}>
						<ComingPart id={UNDER_THE_HOOD} title="Under the hood" />
						<ComingPart id={CHALLENGE} title="The challenge" />
					</Stack>
				</div>
			</Stack>
		</div>
	);
}

/** What a visitor learns and how long it takes, then the links for the ones who know the topic already. */
function BeforeStarting({ next }: { next: string }) {
	return (
		<Stack gap={2}>
			<Text>You will learn how a page can answer a press before the server does.</Text>
			{/* Next.js brings its own React, so the version in package.json is not the one that runs. */}
			<Text size="small" tone="quiet">
				About 4 minutes. Tested on Next.js {next} and the React it includes.
			</Text>
			<nav aria-label="Skip to a part of this page">
				<Stack row>
					<Text as="span">Skip to</Text>
					<JumpLink to={CODE}>Code</JumpLink>
					<JumpLink to={UNDER_THE_HOOD}>Under the hood</JumpLink>
					<JumpLink to={CHALLENGE}>Challenge</JumpLink>
				</Stack>
			</nav>
		</Stack>
	);
}

/** The place of a part that isn't built yet, so that the links above already lead to it (#403, #404). */
function ComingPart({ id, title }: { id: string; title: string }) {
	return (
		<div className="scroll-mt-6" id={id}>
			<Card>
				<Stack gap={2}>
					<Text size="heading">{title}</Text>
					<Text tone="quiet">This part is still being built.</Text>
				</Stack>
			</Card>
		</div>
	);
}
