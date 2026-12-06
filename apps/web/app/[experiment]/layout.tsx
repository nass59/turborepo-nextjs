import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getExperiment, listExperiments } from "@/lib/experiments";
import { ExperimentView } from "./experiment-view";

export function generateStaticParams() {
	return listExperiments().map((e) => ({ experiment: e.slug }));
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
	if (!entry) notFound();
	const { slug, experiment, trace, steps, code, testedOn, Visualization, live } = entry;

	return (
		<ExperimentView
			code={code}
			codePath={experiment.code}
			slug={slug}
			sources={experiment.sources}
			steps={steps}
			testedOn={testedOn}
			intro={experiment.intro}
			live={Boolean(live)}
			title={experiment.title}
			trace={trace}
			Visualization={Visualization}
			vocabulary={experiment.vocabulary}
		>
			{children}
		</ExperimentView>
	);
}
