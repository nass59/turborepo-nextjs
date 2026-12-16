import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { baseMetadata } from "@/config/metadata";
import { getExperiment, listExperiments } from "@/lib/experiments";

export function generateStaticParams() {
	return listExperiments().flatMap((e) =>
		e.experiment.steps.map((_, i) => ({ experiment: e.slug, step: String(i + 1) })),
	);
}

async function find(params: PageProps<"/[experiment]/[step]">["params"]) {
	const { experiment: slug, step } = await params;
	const entry = getExperiment(slug);
	const current = entry?.steps[Number(step) - 1];

	if (!entry || !current || String(Number(step)) !== step) {
		notFound();
	}

	return { entry, current };
}

export async function generateMetadata({
	params,
}: PageProps<"/[experiment]/[step]">): Promise<Metadata> {
	const { entry, current } = await find(params);
	const { title, summary } = entry.experiment;
	// Nested metadata replaces openGraph, twitter and alternates whole: without its own URL, a
	// Step would name the homepage as its canonical page and as og:url, and shares would show it.
	const url = `/${entry.slug}/${(await params).step}`;
	const thumbnail = entry.thumbnail && {
		url: entry.thumbnail.light.src,
		width: 1200,
		height: 630,
		alt: title,
	};

	return {
		title: `${current.title} · ${title}`,
		description: current.text,
		alternates: { canonical: url },
		openGraph: {
			...baseMetadata.openGraph,
			url,
			title,
			description: summary,
			images: thumbnail ? [thumbnail] : baseMetadata.openGraph?.images,
		},
		twitter: {
			...baseMetadata.twitter,
			title,
			description: summary,
			images: thumbnail ? [thumbnail] : baseMetadata.twitter?.images,
		},
	};
}

/** Rejects unknown Steps. Inside Suspense, so the shared App Shell never depends on the URL. */
async function StepGuard({ params }: PageProps<"/[experiment]/[step]">) {
	await find(params);

	return null;
}

/** The Step itself is drawn by the Experiment layout; this segment only gives it a URL. */
export default function StepPage(props: PageProps<"/[experiment]/[step]">) {
	return (
		<Suspense>
			<StepGuard {...props} />
		</Suspense>
	);
}
