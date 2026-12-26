import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { experimentMetadata } from "@/config/metadata";
import { getExperiment, listStepsExperiments } from "@/lib/experiments";

export function generateStaticParams() {
	return listStepsExperiments().flatMap((e) =>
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

	return experimentMetadata({
		url: `/${entry.slug}/${(await params).step}`,
		title: `${current.title} · ${title}`,
		description: current.text,
		experiment: { title, summary, thumbnail: entry.thumbnail },
	});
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
