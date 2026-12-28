import { HandsOnPage } from "@workspace/design-system/components/hands-on-page";
import { Stack } from "@workspace/design-system/components/stack";
import type { HandsOnPageProps } from "@workspace/trace";
import { Challenge } from "./challenge/challenge";
import { ListFiles } from "./code";
import { NoteLab } from "./note-lab";
import { boxEvents } from "./try-it/events";

export default function Page({ experiment, trace, code, testedOn, finished }: HandsOnPageProps) {
	if (!trace || !testedOn.next) {
		throw new Error("The timeline needs a Reference Trace: run `record`");
	}

	return (
		<HandsOnPage
			experiment={experiment}
			goal="You will learn how React decides which row keeps what you typed."
			minutes={4}
			// Next.js brings its own React, so the version in package.json is not the one that runs.
			testedOn={`Next.js ${testedOn.next} and the React it includes`}
		>
			<NoteLab
				quotes={experiment.quotes}
				recorded={{ trace: boxEvents(trace.events), on: testedOn.next }}
				vocabulary={experiment.vocabulary}
			>
				<ListFiles code={code} experiment={experiment} />
			</NoteLab>
			<Stack narrow>
				<Challenge finished={finished} />
			</Stack>
		</HandsOnPage>
	);
}
