import { type Level, LEVELS, type Shipped } from "@workspace/trace";
import type { StaticImageData } from "next/image";

/** What the sidebar and search need to know about an Experiment: plain data, safe to send to the client. */
export type ExperimentLink = {
	slug: string;
	/** The address that opens it. */
	path: string;
	title: string;
	topic: string;
	formerTitle?: string;
	published: string;
	shipped: Shipped;
	tags: string[];
	level: Level;
	/** The titles of its Steps; empty in the Hands-on format. */
	steps: string[];
	/** The stored progress that makes it Finished: its last Step, or the last one its Steps version had. */
	finishedAt: number;
	/** One plain line on what the Experiment shows; may hold `code` spans. */
	summary: string;
	/** True when a visitor can Run its Demo. */
	live: boolean;
	thumbnail?: Thumbnail;
};

/** The address of every page of an Experiment: one per Step, or its only page. */
export const pagesOf = ({ slug, path, steps }: Pick<ExperimentLink, "slug" | "path" | "steps">) =>
	steps.length === 0 ? [path] : steps.map((_, i) => `/${slug}/${i + 1}`);

/** "Next.js 16 · October 2025": the release that shipped the feature and its month. */
export const shippedLabel = ({ release, date }: Shipped) => {
	const month = new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
		month: "long",
		year: "numeric",
		timeZone: "UTC",
	});

	return release ? `${release} · ${month}` : month;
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

/** The Experiments at one of the chosen Levels, in their given order. No Levels keeps them all. O(n). */
export const filterByLevels = <T extends { level: Level }>(experiments: T[], levels: Level[]) =>
	levels.length === 0 ? experiments : experiments.filter((e) => levels.includes(e.level));

/**
 * Whether search shows an item: every word typed is somewhere in its label or keywords. Matching
 * loose letters instead finds "The cost" in "Why was the second build so fast?".
 * O(words × text) per item; the index holds a few hundred short items.
 */
export const matchesSearch = (item: { label?: string; keywords?: string[] }, query: string) => {
	const text = [item.label ?? "", ...(item.keywords ?? [])].join(" ").toLowerCase();

	return query
		.toLowerCase()
		.split(/\s+/)
		.every((word) => text.includes(word));
};

/** The time an Experiment needs, from its number of Steps: no visitor was timed, so never in minutes. */
export const timeNeeded = (steps: number) => (steps <= 5 ? "Short" : "Medium");

export type SortBy = "shipped" | "topic";

/** A sorted copy: newest Shipped date first (ties by Topic), or by Topic A to Z: most titles start with How or Why. */
export const sortExperiments = <T extends { topic: string; shipped: Shipped }>(
	experiments: T[],
	by: SortBy,
) =>
	[...experiments].sort((a, b) =>
		by === "shipped"
			? b.shipped.date.localeCompare(a.shipped.date) || a.topic.localeCompare(b.topic)
			: a.topic.localeCompare(b.topic),
	);

/**
 * The homepage's New section: every Experiment whose feature Shipped in the three months before
 * `today`, newest first, with `isNew`. Under `min`, the most recently Shipped others fill it up.
 */
export const pickNew = <T extends { topic: string; shipped: Shipped }>(
	experiments: T[],
	today: Date,
	min = 3,
) => {
	// Same day three months back, clamped to that month's last day: May 31 gives Feb 28, not Mar 3.
	const y = today.getUTCFullYear();
	const m = today.getUTCMonth() - 3;
	const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
	const cutoff = new Date(Date.UTC(y, m, Math.min(today.getUTCDate(), last)))
		.toISOString()
		.slice(0, 10);
	const all = sortExperiments(experiments, "shipped").map((e) => ({
		experiment: e,
		isNew: e.shipped.date >= cutoff,
	}));
	const fresh = all.filter((e) => e.isNew);

	return fresh.length >= min ? fresh : all.slice(0, min);
};

type Course = {
	slug: string;
	level: Level;
	shipped: Shipped;
	prerequisite?: { experiment?: string };
};

/**
 * The Experiment to offer after this one: one that builds on it (names it as its Prerequisite), else
 * the next one by Level, then oldest Shipped first, back to the start after the last. O(n log n).
 */
export const nextExperiment = <T extends Course>(slug: string, experiments: T[]): T | undefined => {
	const buildsOn = experiments.find((e) => e.prerequisite?.experiment === slug);

	if (buildsOn) {
		return buildsOn;
	}

	const course = [...experiments].sort(
		(a, b) =>
			LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level) ||
			a.shipped.date.localeCompare(b.shipped.date),
	);
	const next = course[(course.findIndex((e) => e.slug === slug) + 1) % course.length];

	return next?.slug === slug ? undefined : next;
};
