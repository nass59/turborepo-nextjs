import {
	type Experiment,
	type HandsOnPageProps,
	parseTrace,
	type RunDemo,
	resolveSteps,
	type VisualizationProps,
} from "@workspace/trace";
import type { ComponentType } from "react";
import { registry } from "@/generated/experiments";
import type { ExperimentLink, Thumbnail } from "@/lib/navigation";

export type RegistryEntry = {
	slug: string;
	experiment: Experiment;
	trace: unknown;
	code: string;
	testedOn: Record<string, string>;
	Visualization: ComponentType<VisualizationProps>;
	/** The scene at Step 1, shot by scripts/thumbnails.ts: the homepage card and the Open Graph image. */
	thumbnail?: Thumbnail;
	/** Only on a Live Experiment: how to Run its Demo, and the Demo page the Run requests, if it has one. */
	live?: { run: RunDemo; Demo?: ComponentType };
};

/** CONTEXT.md: Hands-on format. What its page receives, and the page itself, from its package. */
export type HandsOnEntry = Omit<HandsOnPageProps, "trace"> & {
	slug: string;
	/** Not live yet: shown only at an unlisted address. */
	preview: boolean;
	/** Unvalidated, like the Reference Trace of a RegistryEntry. */
	trace?: unknown;
	Page: ComponentType<HandsOnPageProps>;
};

/** Every Experiment, newest first. */
export function listExperiments() {
	return [...registry].sort((a, b) => b.experiment.published.localeCompare(a.experiment.published));
}

/** The Live Experiment with this slug, or undefined if there is none. */
export function getLiveExperiment(slug: string) {
	const entry = registry.find((e) => e.slug === slug);

	return entry?.live ? { ...entry, live: entry.live } : undefined;
}

/** The path the site serves a Live Experiment's Demo page on. */
export const demoPath = (slug: string) => `/demos/${slug}`;

/** One Experiment with its Reference Trace validated and its Steps resolved. Throws if broken. */
export function getExperiment(slug: string) {
	const entry = registry.find((e) => e.slug === slug);

	if (!entry) {
		return undefined;
	}

	const { vocabulary, steps, runStart } = entry.experiment;
	const trace = parseTrace(entry.trace, vocabulary);

	return { ...entry, trace, steps: resolveSteps(steps, trace, vocabulary, runStart) };
}

/** Every Experiment as a link, newest first. */
export function listExperimentLinks(): ExperimentLink[] {
	return listExperiments().map(({ slug, experiment, live, thumbnail }) => ({
		slug,
		title: experiment.title,
		topic: experiment.topic,
		formerTitle: experiment.formerTitle,
		published: experiment.published,
		shipped: experiment.shipped,
		tags: experiment.tags,
		level: experiment.level,
		steps: experiment.steps.map((step) => step.title),
		summary: experiment.summary,
		live: Boolean(live),
		thumbnail,
	}));
}
