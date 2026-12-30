import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import type { ReactNode } from "react";
import { BeforeAfter } from "./before-after";
import { CHAPTERS, type Lesson } from "./chapters";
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
						<Part title="Why this way">
							<div className="grid gap-x-8 gap-y-4 md:grid-cols-2">
								{why.map((reason) => (
									<Text key={reason}>{reason}</Text>
								))}
							</div>
						</Part>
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
						<Part title="What we learned">
							<ul className="grid gap-8 md:grid-cols-2">
								{learned.map((lesson) => (
									<LessonCard key={lesson.title} {...lesson} />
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

/** The verdict first, then the numbers, then the reason. */
function LessonCard({ title, isKept, numbers, text }: Lesson) {
	return (
		<li className="flex flex-col gap-4 rounded-panel border-2 border-line bg-surface p-4 md:p-6">
			<div className="flex flex-col gap-1">
				<Text as="span" size="small" tone={isKept ? "confirmed" : "refused"}>
					<strong>{isKept ? "✓ We kept it" : "✗ We dropped it"}</strong>
				</Text>
				<h4 className="font-bold text-lg">{title}</h4>
			</div>
			<dl className="grid grid-cols-2 gap-4">
				{numbers.map(({ label, value }) => (
					<div className="flex flex-col-reverse justify-end" key={label}>
						<dt className="text-quiet text-sm">{label}</dt>
						<dd className="font-bold text-2xl">{value}</dd>
					</div>
				))}
			</dl>
			<Text>{text}</Text>
		</li>
	);
}
