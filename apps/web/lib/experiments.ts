import {
	type Experiment,
	parseTrace,
	resolveSteps,
	type VisualizationProps,
} from "@workspace/trace";
import type { ComponentType } from "react";
import { registry } from "@/generated/experiments";

export type RegistryEntry = {
	slug: string;
	experiment: Experiment;
	trace: unknown;
	code: string;
	testedOn: Record<string, string>;
	Visualization: ComponentType<VisualizationProps>;
};

/** Every Experiment, newest first. */
export function listExperiments() {
	return [...registry].sort((a, b) => b.experiment.published.localeCompare(a.experiment.published));
}

/** One Experiment with its Reference Trace validated and its Steps resolved. Throws if broken. */
export function getExperiment(slug: string) {
	const entry = registry.find((e) => e.slug === slug);
	if (!entry) return undefined;
	const { vocabulary, steps } = entry.experiment;
	const trace = parseTrace(entry.trace, vocabulary);
	return { ...entry, trace, steps: resolveSteps(steps, trace, vocabulary) };
}
