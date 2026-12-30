import { SidePanel } from "@workspace/design-system/components/side-panel";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { hasChapter } from "./addresses";
import { BeforeAfter } from "./before-after";
import { CHAPTERS } from "./chapters";
import { StoryLink } from "./story-link";

export type ChapterPanelProps = {
	path: string;
	open: boolean;
	onOpenChange: (open: boolean) => void;
};

/** The Chapters about the page at this path. */
export default function ChapterPanel({ path, ...panel }: ChapterPanelProps) {
	const chapters = CHAPTERS.filter(({ slug }) => hasChapter(slug, path));

	return (
		<SidePanel {...panel} title="Behind this page">
			<Stack gap={12}>
				{chapters.map(({ slug, title, need, before, after }) => (
					<Stack gap={6} key={slug}>
						<Stack gap={2}>
							<Text as="h3" size="heading">
								{title}
							</Text>
							<Text>{need}</Text>
						</Stack>
						<BeforeAfter after={after} before={before} stacked />
						<StoryLink href={`/story#${slug}`}>See the code and why</StoryLink>
					</Stack>
				))}
			</Stack>
		</SidePanel>
	);
}
