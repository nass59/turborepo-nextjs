import { JumpLink } from "@workspace/design-system/components/jump-link";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { CHALLENGE, CODE, UNDER_THE_HOOD } from "@workspace/design-system/lib/page-ids";
import type { ReactNode } from "react";

type HandsOnPageProps = {
	experiment: { topic: string; title: string; intro: string };
	/** One sentence: "You will learn…". */
	goal: string;
	/** How long the page takes to read and to use. */
	minutes: number;
	/** What it was tested on, such as "Next.js 16.5.3". */
	testedOn: string;
	/** Every part, from Try it to the Challenge. A `Stack` with `narrow` keeps one as wide as the title. */
	children: ReactNode;
};

/** CONTEXT.md: Hands-on format. The page's frame: its question, then links for the ones who know the topic already. */
export function HandsOnPage(props: HandsOnPageProps) {
	const { experiment, goal, minutes, testedOn, children } = props;

	return (
		<div className="mx-auto w-full max-w-7xl px-4 py-6 md:py-8">
			<Stack gap={8}>
				<Stack narrow>
					<Text size="small" tone="quiet">
						{experiment.topic}
					</Text>
					<Text size="title">{experiment.title}</Text>
					<Text size="lead">{experiment.intro}</Text>
					<Stack gap={2}>
						<Text>{goal}</Text>
						<Text size="small" tone="quiet">
							About {minutes} minutes. Tested on {testedOn}.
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
				</Stack>
				{children}
			</Stack>
		</div>
	);
}
