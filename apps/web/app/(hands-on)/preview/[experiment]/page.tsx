import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getHandsOn } from "@/lib/experiments";
import { HandsOnPage } from "../../hands-on-page";

type Props = PageProps<"/preview/[experiment]">;

// The same for every preview, so it is in the page's first HTML. An empty `alternates` drops the root
// layout's canonical URL, which would name the homepage.
export const metadata: Metadata = {
	title: "Preview",
	alternates: {},
	robots: { index: false },
};

/**
 * `/preview/<slug>`: a Hands-on version that isn't live yet. No page links here. It has no
 * `generateStaticParams`: Next.js refuses an empty list, and most of the time nothing is in preview.
 */
export default function PreviewPage(props: Props) {
	return (
		<Suspense>
			<Preview {...props} />
		</Suspense>
	);
}

async function Preview({ params }: Props) {
	const entry = getHandsOn((await params).experiment, { preview: true });

	if (!entry) {
		notFound();
	}

	return <HandsOnPage entry={entry} />;
}
