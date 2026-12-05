import { notFound } from "next/navigation";
import { getExperiment, listExperiments } from "@/lib/experiments";
import { ExperimentView } from "./experiment-view";

export function generateStaticParams() {
	return listExperiments().map((e) => ({ experiment: e.slug }));
}

/** The Experiment shell stays mounted across Steps, so the Visualization can animate between them. */
export default async function ExperimentLayout({ children, params }: LayoutProps<"/[experiment]">) {
	const entry = getExperiment((await params).experiment);
	if (!entry) notFound();
	const { slug, experiment, trace, steps, code, testedOn, Visualization } = entry;

	return (
		<ExperimentView
			code={code}
			codePath={experiment.code}
			slug={slug}
			sources={experiment.sources}
			steps={steps}
			testedOn={testedOn}
			title={experiment.title}
			trace={trace}
			Visualization={Visualization}
			vocabulary={experiment.vocabulary}
		>
			{children}
		</ExperimentView>
	);
}
