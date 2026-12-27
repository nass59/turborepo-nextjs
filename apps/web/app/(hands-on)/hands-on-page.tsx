import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import { cn } from "@workspace/design-system/lib/utils";
import { HandsOnTools } from "@/components/hands-on-tools";
import { RecordFinished } from "@/components/record-finished";
import { experimentLink, type getHandsOn, listExperimentLinks } from "@/lib/experiments";
import { PageEnd } from "./page-end";
import { QUIET_BUTTON } from "./quiet-button";

/** Draws the page a Hands-on Experiment's package exports, live or in preview, with the way back and the tools. */
export function HandsOnPage({ entry }: { entry: NonNullable<ReturnType<typeof getHandsOn>> }) {
	const { Page, slug, experiment, trace, code, testedOn } = entry;
	const { finishedAt } = experimentLink(entry);
	const questions = listExperimentLinks().map(({ path, title, topic, formerTitle, tags }) => ({
		path,
		title,
		topic,
		keywords: formerTitle ? [formerTitle, ...tags] : tags,
	}));

	return (
		<HandsOnTools questions={questions}>
			<Link className={cn(QUIET_BUTTON, "m-4 self-start")} href="/">
				<ArrowLeftIcon aria-hidden className="size-4" />
				All questions
			</Link>
			<Page
				code={code}
				experiment={experiment}
				finished={<RecordFinished finishedAt={finishedAt} slug={slug} />}
				testedOn={testedOn}
				trace={trace}
			/>
			<PageEnd slug={slug} sources={experiment.sources} title={experiment.title} />
		</HandsOnTools>
	);
}
