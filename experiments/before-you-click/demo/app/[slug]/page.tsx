import { cacheLife, navigation, prefetch } from "next/cache";
import { Suspense } from "react";

type Params = { params: Promise<{ slug: string }> };

export default function TripPage({ params }: Params) {
	return (
		<main>
			<h1>Your trip</h1>
			<Suspense fallback={<p>Drawing the map…</p>}>
				<RouteMap params={params} />
			</Suspense>
			<Suspense fallback={<p>Collecting reviews…</p>}>
				<Reviews params={params} />
			</Suspense>
		</main>
	);
}

async function RouteMap({ params }: Params) {
	await prefetch(); // skipped by prefetch="shell"
	const { slug } = await params;

	return <p>{await getRouteMap(slug)}</p>;
}

async function Reviews({ params }: Params) {
	await navigation(); // skipped by prefetch="shell" and prefetch="prefetch"
	const { slug } = await params;

	return <p>{await getReviews(slug)}</p>;
}

async function getRouteMap(slug: string) {
	"use cache";
	cacheLife("hours");
	console.log(`rendered prefetch ${slug}`); // a cache hit doesn't get here
	await new Promise((r) => setTimeout(r, 600)); // stands in for a map service

	return `Route map of ${slug}`;
}

async function getReviews(slug: string) {
	"use cache";
	cacheLife("hours");
	console.log(`rendered navigation ${slug}`);
	await new Promise((r) => setTimeout(r, 600)); // stands in for a reviews database

	return `Traveller reviews of ${slug}`;
}
