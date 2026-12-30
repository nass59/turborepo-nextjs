import { type Snippet as SnippetData, sourceUrl } from "./docs";
import { StoryLink } from "./story-link";

/** A few lines of code, and the way to the whole file. `label` names it for people who don't see where it is. */
export function Snippet({ code, source, label }: SnippetData & { label: string }) {
	return (
		<figure className="flex min-w-0 flex-col gap-2">
			<pre
				aria-label={label}
				className="overflow-x-auto rounded-panel bg-soft p-4 font-mono text-sm outline-none outline-focus focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-solid"
				role="region"
				tabIndex={0}
			>
				<code className="bg-transparent p-0 text-text">{code.replaceAll("\t", "  ")}</code>
			</pre>
			<figcaption className="text-sm">
				<StoryLink href={sourceUrl(source)}>
					See it in {source.path.split("/").at(-1)} on GitHub
				</StoryLink>
			</figcaption>
		</figure>
	);
}
