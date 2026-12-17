import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getExperiment, listExperiments } from "@/lib/experiments";
import { highlight } from "@/lib/highlight";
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

	if (!entry) {
		notFound();
	}

	const { slug, experiment, trace, steps, code, testedOn, Visualization, live } = entry;
	const { lines, probes } = await highlight(code, experiment.code);

	return (
		<ExperimentView
			code={lines}
			probes={probes}
			codePath={experiment.code}
			slug={slug}
			shipped={experiment.shipped}
			sources={experiment.sources}
			steps={steps}
			testedOn={testedOn}
			intro={experiment.intro}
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
