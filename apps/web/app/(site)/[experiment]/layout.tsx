import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
	experimentPath,
	getExperiment,
	listExperiments,
	listStepsExperiments,
} from "@/lib/experiments";
import { highlight } from "@/lib/highlight";
import { nextExperiment } from "@/lib/navigation";
import { ExperimentView } from "./experiment-view";

export function generateStaticParams() {
	return listStepsExperiments().map((e) => ({ experiment: e.slug }));
}

/**
 * The Experiment shell stays mounted across Steps, so the Visualization can animate between them.
 * The URL is read inside Suspense, so every link to the route shares one App Shell.
 */
export default function ExperimentLayout(props: LayoutProps<"/[experiment]">) {
	return (
		<Suspense fallback={<div className="flex-1" />}>
			<Experiment {...props} />
		</Suspense>
	);
}

async function Experiment({ children, params }: LayoutProps<"/[experiment]">) {
	const entry = getExperiment((await params).experiment);

	if (!entry) {
		notFound();
	}

	const { slug, experiment, trace, steps, code, testedOn, Visualization, live } = entry;
	const lines = await highlight(code, experiment.code);
	const { level, prerequisite } = experiment;
	// Only the title, from the registry: a broken Trace there must not break this page.
	const all = listExperiments();
	const playFirst = all.find((e) => e.slug === prerequisite?.experiment);
	const next = nextExperiment(
		slug,
		all.map((e) => ({ slug: e.slug, path: experimentPath(e), ...e.experiment })),
	);

	return (
		<ExperimentView
			code={lines}
			codePath={experiment.code}
			slug={slug}
			shipped={experiment.shipped}
			sources={experiment.sources}
			steps={steps}
			testedOn={testedOn}
			intro={experiment.intro}
			level={level}
			takeaway={experiment.takeaway}
			nextExperiment={next && { path: next.path, title: next.title }}
			prerequisite={
				prerequisite && {
					text: prerequisite.text,
					playFirst: playFirst
						? { path: experimentPath(playFirst), title: playFirst.experiment.title }
						: undefined,
				}
			}
			live={Boolean(live)}
			runStart={experiment.runStart}
			tags={experiment.tags}
			title={experiment.title}
			trace={trace}
			Visualization={Visualization}
			vocabulary={experiment.vocabulary}
		>
			{children}
		</ExperimentView>
	);
}
