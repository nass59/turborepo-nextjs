import type { StaticImageData } from "next/image";

/** What the sidebar and search need to know about an Experiment: plain data, safe to send to the client. */
export type ExperimentLink = {
	slug: string;
	title: string;
	published: string;
	tags: string[];
	steps: string[];
	/** One plain line on what the Experiment shows; may hold `code` spans. */
	summary: string;
	/** True when a visitor can Run its Demo. */
	live: boolean;
	thumbnail?: Thumbnail;
};

/** An Experiment's scene at Step 1, in each colour scheme. */
export type Thumbnail = { light: StaticImageData; dark: StaticImageData };

/** Every Tag in use, sorted. O(n log n) in Experiments; fine for thousands, the sidebar's real limit. */
export const listTags = (experiments: ExperimentLink[]) =>
	[...new Set(experiments.flatMap((e) => e.tags))].sort();

/**
 * The Experiments with at least one of the chosen Tags, each once, in their given order. No Tags keeps them all.
 * O(n × t × c) for n Experiments, t Tags each and c chosen Tags; t and c stay tiny, so effectively O(n).
 */
export const filterByTags = <T extends { tags: string[] }>(experiments: T[], tags: string[]) =>
	tags.length === 0 ? experiments : experiments.filter((e) => e.tags.some((t) => tags.includes(t)));
