import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import type { ReactNode } from "react";
import { BeforeAfter } from "./before-after";
import { CHAPTERS } from "./chapters";
import { DOCS } from "./docs";
import { StoryLink } from "./story-link";

/** All the Chapters in order. */
export function Story() {
	return (
		<Stack gap={16}>
			{CHAPTERS.map(({ slug, title, need, before, after, why, tools, learned }, index) => (
				<section
					aria-labelledby={`${slug}-title`}
					className="scroll-mt-8 border-text border-t-2 pt-6"
					id={slug}
					key={slug}
				>
					<Stack gap={12}>
						<Stack gap={2}>
							<Text tone="quiet">Chapter {index + 1}</Text>
							<Text id={`${slug}-title`} size="heading">
								{title}
							</Text>
							<Text size="lead">{need}</Text>
						</Stack>
						<BeforeAfter after={after} before={before} withCode />
						<div className="grid gap-8 md:grid-cols-2">
							<Part title="Why this way">
								<Paragraphs texts={why} />
							</Part>
							<Part title="What we learned">
								<Paragraphs texts={learned} />
							</Part>
						</div>
						<Part title="What we used">
							<ul className="grid gap-8 md:grid-cols-2">
								{tools.map((tool) => (
									<li className="border-line border-t-2 pt-3" key={tool.name}>
										<Stack gap={2}>
											<h4 className="text-lg">
												<StoryLink href={DOCS[tool.doc]}>{tool.name}</StoryLink>
											</h4>
											<Text>{tool.why}</Text>
										</Stack>
									</li>
								))}
							</ul>
						</Part>
					</Stack>
				</section>
			))}
		</Stack>
	);
}

function Part({ title, children }: { title: string; children: ReactNode }) {
	return (
		<Stack>
			<h3 className="font-bold text-xl">{title}</h3>
			{children}
		</Stack>
	);
}

const Paragraphs = ({ texts }: { texts: string[] }) =>
	texts.map((text) => <Text key={text}>{text}</Text>);
