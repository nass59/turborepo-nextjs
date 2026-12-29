import { Text } from "@workspace/design-system/components/text";
import type { ISLANDS } from "@/lib/islands";
import { IslandScene } from "./island-scene";
import { TextLink } from "./text-link";

/** Islands side by side where there is room, each leading to its page. */
export function IslandList({ islands }: { islands: readonly (typeof ISLANDS)[number][] }) {
	return (
		<ul className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
			{islands.map(({ slug, name, summary }) => (
				<li className="flex flex-col gap-2" key={slug}>
					<IslandScene island={slug} />
					<Text as="h3" size="heading">
						<TextLink href={`/islands/${slug}`}>{name}</TextLink>
					</Text>
					<Text tone="quiet">{summary}</Text>
				</li>
			))}
		</ul>
	);
}
