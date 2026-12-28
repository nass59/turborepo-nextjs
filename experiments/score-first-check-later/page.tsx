import { HandsOnPage } from "@workspace/design-system/components/hands-on-page";
import { Stack } from "@workspace/design-system/components/stack";
import type { HandsOnPageProps } from "@workspace/trace";
import { Challenge } from "./challenge/challenge";
import { HeartFiles } from "./code";
import { LikeLab } from "./like-lab";
import { likeEvents } from "./try-it/events";

export default function Page({ experiment, trace, code, testedOn, finished }: HandsOnPageProps) {
	if (!trace || !testedOn.next) {
		throw new Error("The timeline needs a Reference Trace: run `record`");
	}

	return (
		<HandsOnPage
			experiment={experiment}
			goal="You will learn how a page can answer a press before the server does."
			minutes={4}
			// Next.js brings its own React, so the version in package.json is not the one that runs.
			testedOn={`Next.js ${testedOn.next} and the React it includes`}
		>
			<LikeLab
				quotes={experiment.quotes}
				recorded={{ events: likeEvents(trace.events), on: testedOn.next }}
				vocabulary={experiment.vocabulary}
			>
				<HeartFiles code={code} experiment={experiment} />
			</LikeLab>
			<Stack narrow>
				<Challenge finished={finished} />
			</Stack>
		</HandsOnPage>
	);
}
