import {
	type Experiment,
	type HandsOnPageProps,
	parseTrace,
	type RunDemo,
	resolveSteps,
	type VisualizationProps,
} from "@workspace/trace";
import type { ComponentType } from "react";
import { handsOnRegistry, registry } from "@/generated/experiments";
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
export type HandsOnEntry = Omit<HandsOnPageProps, "trace" | "finished"> & {
	slug: string;
	/** Not live yet: shown only at an unlisted address. */
	preview: boolean;
	/** Unvalidated, like the Reference Trace of a RegistryEntry. */
	trace?: unknown;
	Page: ComponentType<HandsOnPageProps>;
	/** The homepage card and the Open Graph image, like a RegistryEntry's. A preview may have none yet. */
	thumbnail?: Thumbnail;
};

type AnyEntry = RegistryEntry | HandsOnEntry;

/** A sorted copy. O(n log n) in Experiments. */
const newestFirst = <T extends AnyEntry>(entries: T[]) =>
	[...entries].sort((a, b) => b.experiment.published.localeCompare(a.experiment.published));

/** The Experiments a visitor can find, in either format, newest first: never one in preview. */
export const publicExperiments = (steps: RegistryEntry[], handsOn: HandsOnEntry[]): AnyEntry[] =>
	newestFirst([...steps, ...handsOn.filter((e) => !e.preview)]);

/** Every Experiment on the site, in either format, newest first. */
export const listExperiments = () => publicExperiments(registry, handsOnRegistry);

/** Every Experiment that still uses the Steps format, newest first. */
export const listStepsExperiments = () => newestFirst(registry);

/** The address that opens an Experiment: its page, or its Step 1 in the Steps format. */
export const experimentPath = ({ slug, experiment }: Pick<AnyEntry, "slug" | "experiment">) =>
	experiment.format === "hands-on" ? `/${slug}` : `/${slug}/1`;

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

/** One version of a Hands-on Experiment, its Reference Trace validated. Throws if the Trace is broken. */
export function getHandsOn(
	slug: string,
	{ preview }: { preview: boolean },
	entries: HandsOnEntry[] = handsOnRegistry,
) {
	const entry = entries.find((e) => e.slug === slug && e.preview === preview);

	if (!entry) {
		return undefined;
	}

	const { trace, experiment } = entry;

	return { ...entry, trace: trace ? parseTrace(trace, experiment.vocabulary) : undefined };
}

/** An Experiment as a link: what the cards, the sidebar, search, the sitemap and the feed show of it. */
export function experimentLink(entry: AnyEntry): ExperimentLink {
	const { slug, experiment, thumbnail } = entry;
	const { title, topic, formerTitle, published, shipped, tags, level, summary } = experiment;
	const about = { title, topic, formerTitle, published, shipped, tags, level, summary };
	const shared = { slug, path: experimentPath(entry), ...about, thumbnail };

	if (experiment.format === "hands-on") {
		// Its Demo runs in the page, so it is always live.
		return { ...shared, steps: [], finishedAt: experiment.formerSteps ?? 1, live: true };
	}

	const steps = experiment.steps.map((step) => step.title);

	return { ...shared, steps, finishedAt: steps.length, live: "live" in entry && !!entry.live };
}

/** Every Experiment as a link, newest first. */
export const listExperimentLinks = () => listExperiments().map(experimentLink);
