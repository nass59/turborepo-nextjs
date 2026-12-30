import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import type { Metadata } from "next";
import { PlaneOverSea } from "@/components/about/plane-over-sea";
import { RouteMap } from "@/components/about/route-map";
import { Container } from "@/components/container";
import { PageHero } from "@/components/page-hero";
import { TextLink } from "@/components/text-link";
import { siteConfig } from "@/config/site";
import { AIR_ROUTES, findIsland, flightMinutes, ISLANDS } from "@/lib/islands";

const FLIGHT_TIMES = AIR_ROUTES.map(([from, to]) => ({
	key: `${from}-${to}`,
	name: `${findIsland(from)?.name} – ${findIsland(to)?.name}`,
	minutes: flightMinutes(from, to),
}));

const LONGEST = Math.max(...FLIGHT_TIMES.map(({ minutes }) => minutes));

export const metadata: Metadata = {
	title: "About",
	description: `${siteConfig.name} links the ${ISLANDS.length} islands of the Tamarinds with small turboprops.`,
};

export default function AboutPage() {
	return (
		<Stack gap={12}>
			<PageHero
				lead={`We fly small turboprops between the islands of the Tamarinds. No flight lasts more than ${LONGEST} minutes.`}
				title="Up, a look at the sea, and down"
			>
				<PlaneOverSea />
			</PageHero>
			<Container>
				<Stack gap={16}>
					<div className="grid gap-8 md:grid-cols-3">
						<Point title="Small planes">
							Propellers need a short runway, and that is all most islands have. They also fly low
							enough to see the reefs.
						</Point>
						<Point title="Direct flights">
							You board on one island and step out on the next. Most of our air routes start in
							Maravelle, where our planes sleep.
						</Point>
						<Point title="Everyone's plane">
							The same flight carries visitors, schoolteachers, the post and the bread. On Brisa
							Cay, eighty people count on it.
						</Point>
					</div>
					<div className="grid items-center gap-8 lg:grid-cols-2">
						<Stack gap={6}>
							<Text size="heading">Where we fly</Text>
							<ul>
								{FLIGHT_TIMES.map(({ key, name, minutes }) => (
									<li
										className="flex justify-between gap-4 border-line border-t py-3 text-lg"
										key={key}
									>
										<span>{name}</span>
										<span className="shrink-0 font-bold">{minutes} min</span>
									</li>
								))}
							</ul>
						</Stack>
						<RouteMap />
					</div>
					<Stack>
						<Text size="heading">None of this exists</Text>
						<Text size="lead">
							The airline, its islands and its planes are invented. The site is real: it is a
							starter for Next.js and Turborepo, and its code is{" "}
							<TextLink href={siteConfig.repository}>on GitHub</TextLink>.
						</Text>
					</Stack>
				</Stack>
			</Container>
		</Stack>
	);
}

function Point({ title, children }: { title: string; children: string }) {
	return (
		<div className="border-text border-t-2 pt-3">
			<Stack gap={2}>
				<Text size="heading">{title}</Text>
				<Text>{children}</Text>
			</Stack>
		</div>
	);
}
