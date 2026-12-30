import { Stack } from "@workspace/design-system/components/stack";
import { PageToMap } from "@workspace/learning/page-to-map";
import { Story } from "@workspace/learning/story";
import type { Metadata } from "next";
import { Container } from "@/components/container";
import { PageHero } from "@/components/page-hero";

export const metadata: Metadata = {
	title: "The story",
	description: "How the site of Next Airlines is built, one feature at a time.",
};

/** Part of the learning layer: packages/learning/README.md says how to remove it. */
export default function StoryPage() {
	return (
		<Stack gap={12}>
			<PageHero
				lead="It grows one feature at a time. Each chapter is one of them: what the airline needed, what changed, and why it was done this way."
				title="How this airline got its site"
			>
				<PageToMap />
			</PageHero>
			<Container>
				<Story />
			</Container>
		</Stack>
	);
}
