import { Text } from "@workspace/design-system/components/text";
import { cn } from "@workspace/design-system/lib/utils";
import Image from "next/image";
import type { Chapter } from "./chapters";
import { sourceUrl } from "./docs";
import { StoryLink } from "./story-link";

type BeforeAfterProps = Pick<Chapter, "before" | "after"> & {
	/** One above the other, where there is no room for two. */
	stacked?: boolean;
	withCode?: boolean;
};

/** What changed for the Passenger and, `withCode`, in the code. */
export function BeforeAfter({
	before,
	after,
	stacked = false,
	withCode = false,
}: BeforeAfterProps) {
	const moments = [
		{ name: "Before", ...before },
		{ name: "After", ...after },
	];

	return (
		<div className={cn("grid gap-8", !stacked && "md:grid-cols-2")}>
			{moments.map(({ name, picture, alt, text, code, source }) => (
				<div className="flex min-w-0 flex-col gap-3" key={name}>
					<p className="font-bold text-lg">{name}</p>
					<Image
						alt={alt}
						className="h-auto w-full rounded-panel border-2 border-line"
						sizes={stacked ? "28rem" : "(min-width: 48rem) 35rem, 100vw"}
						src={picture}
					/>
					<Text>{text}</Text>
					{withCode && (
						<figure className="flex flex-col gap-2">
							<pre
								aria-label={`The code, ${name.toLowerCase()}`}
								className="overflow-x-auto rounded-panel bg-soft p-4 font-mono text-sm outline-none outline-focus focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-solid"
								role="region"
								tabIndex={0}
							>
								<code className="bg-transparent p-0 text-text">{code.replaceAll("\t", "  ")}</code>
							</pre>
							<figcaption className="text-sm">
								<StoryLink href={sourceUrl(source)}>
									The whole {source.path.split("/").at(-1)} on GitHub
								</StoryLink>
							</figcaption>
						</figure>
					)}
				</div>
			))}
		</div>
	);
}
