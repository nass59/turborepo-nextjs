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
	const metadata: Metadata = { title: `${current.title} · ${title}`, description: current.text };

	if (!entry.thumbnail) {
		return metadata;
	}

	// A shared link shows the Experiment's scene. Nested metadata replaces openGraph and twitter
	// whole, so the site's own fields are spread back in.
	const images = [{ url: entry.thumbnail.light.src, width: 1200, height: 630, alt: title }];

	return {
		...metadata,
		openGraph: { ...baseMetadata.openGraph, title, description: summary, images },
		twitter: { ...baseMetadata.twitter, title, description: summary, images },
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
