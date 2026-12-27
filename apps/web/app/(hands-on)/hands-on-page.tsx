import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import { HandsOnTools } from "@/components/hands-on-tools";
import { RecordFinished } from "@/components/record-finished";
import { experimentLink, type getHandsOn, listExperimentLinks } from "@/lib/experiments";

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
			<Link
				className="m-4 inline-flex min-h-11 items-center gap-2 self-start rounded-control border-2 border-quiet bg-surface px-4 font-semibold text-base text-text no-underline outline-none outline-focus transition duration-150 ease-out hover:border-on-action hover:bg-action hover:text-on-action focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-solid motion-safe:active:scale-98"
				href="/"
			>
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
		</HandsOnTools>
	);
}
