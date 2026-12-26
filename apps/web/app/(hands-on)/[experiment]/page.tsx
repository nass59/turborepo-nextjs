import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { experimentMetadata } from "@/config/metadata";
import { getHandsOn, listExperiments } from "@/lib/experiments";
import { HandsOnPage } from "../hands-on-page";

type Props = PageProps<"/[experiment]">;

export function generateStaticParams() {
	return listExperiments().map((e) => ({ experiment: e.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
	const entry = getHandsOn((await params).experiment, { preview: false });

	if (!entry) {
		return {};
	}

	const { title, summary } = entry.experiment;

	return experimentMetadata({
		url: `/${entry.slug}`,
		title,
		description: summary,
		experiment: { title, summary, thumbnail: entry.thumbnail },
	});
}

/** `/<slug>`: a Hands-on Experiment's page, or Step 1 of an Experiment that still uses Steps. */
export default function ExperimentPage(props: Props) {
	return (
		<Suspense>
			<Experiment {...props} />
		</Suspense>
	);
}

async function Experiment({ params }: Props) {
	const slug = (await params).experiment;
	const entry = getHandsOn(slug, { preview: false });

	if (entry) {
		return <HandsOnPage entry={entry} />;
	}

	if (!listExperiments().some((e) => e.slug === slug)) {
		notFound();
	}

	redirect(`/${slug}/1`);
}
