import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { IslandList } from "@/components/island-list";
import { IslandScene } from "@/components/island-scene";
import { directFrom, findIsland, ISLANDS } from "@/lib/islands";

type Props = PageProps<"/islands/[slug]">;

export const generateStaticParams = () => ISLANDS.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
	const island = findIsland((await params).slug);

	return island ? { title: island.name, description: island.summary } : {};
}

export default async function IslandPage({ params }: Props) {
	const island = findIsland((await params).slug);

	if (!island) {
		notFound();
	}

	return (
		<Stack gap={12}>
			<IslandScene island={island.slug} />
			<Stack>
				<Text size="title">{island.name}</Text>
				<Text size="lead">{island.description}</Text>
			</Stack>
			<Stack>
				<Text size="heading">What to go for</Text>
				<ul className="flex list-disc flex-col gap-2 pl-6">
					{island.highlights.map((highlight) => (
						<li key={highlight}>{highlight}</li>
					))}
				</ul>
			</Stack>
			<Stack gap={6}>
				<Text size="heading">Direct from {island.name}</Text>
				<IslandList islands={directFrom(island.slug)} />
			</Stack>
		</Stack>
	);
}
