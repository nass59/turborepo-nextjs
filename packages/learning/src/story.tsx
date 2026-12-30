import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { cn } from "@workspace/design-system/lib/utils";
import type { ReactNode } from "react";
import { BeforeAfter } from "./before-after";
import { CHAPTERS, type Lesson, type Tool } from "./chapters";
import { DOCS } from "./docs";
import { Snippet } from "./snippet";
import { StoryLink } from "./story-link";

/** All the Chapters in order. */
export function Story() {
	return (
		<Stack gap={16}>
			{CHAPTERS.map(({ slug, title, need, before, after, choices, tools, learned }, index) => (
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
						<Part title="The way we chose, and why">
							<ul className="grid gap-8 md:grid-cols-2">
								{choices.map(({ way, instead, why }) => (
									<li className="border-line border-t-2 pt-3" key={way}>
										<Stack gap={2}>
											<h4 className="font-bold text-lg">{way}</h4>
											<Text tone="quiet">Instead of {instead}.</Text>
											<Text>{why}</Text>
										</Stack>
									</li>
								))}
							</ul>
						</Part>
						<Part title="What we used">
							<ul className="grid gap-8 md:grid-cols-2">
								{codeFirst(tools).map((tool) => (
									<ToolItem key={tool.name} {...tool} />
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

/** So that the ones without code, half as wide, fill the last rows side by side. */
const codeFirst = (tools: Tool[]) => [
	...tools.filter(({ snippet }) => snippet),
	...tools.filter(({ snippet }) => !snippet),
];

/** With code, a whole row: the words on one side, the code on the other. Without, half a row. */
function ToolItem({ name, doc, why, snippet }: Tool) {
	return (
		<li
			className={cn(
				"grid min-w-0 gap-x-8 gap-y-4 border-line border-t-2 pt-3",
				snippet && "md:col-span-2 md:grid-cols-2",
			)}
		>
			<Stack gap={2}>
				<h4 className="text-lg">
					<StoryLink href={DOCS[doc]}>{name}</StoryLink>
				</h4>
				<Text>{why}</Text>
			</Stack>
			{snippet && <Snippet {...snippet} label={`The code for ${name}`} />}
		</li>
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
