import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import type { Source } from "@workspace/trace";
import { MessagesSquareIcon } from "lucide-react";
import { discussUrl } from "@/config/site";
import { BookmarkButton } from "./bookmark-button";
import { QUIET_BUTTON } from "./quiet-button";

type PageEndProps = { slug: string; title: string; sources: Source[] };

/** What closes every Hands-on page: where its facts come from, then the ways to keep it or talk about it. */
export function PageEnd({ slug, title, sources }: PageEndProps) {
	return (
		<section aria-labelledby="sources" className="px-4 pb-8">
			<div className="mx-auto w-full max-w-4xl">
				<Stack gap={6}>
					<Stack gap={2}>
						<Text id="sources" size="heading">
							Sources
						</Text>
						<ul>
							{sources.map((source) => (
								<li key={source.url}>
									<a
										className="inline-flex min-h-11 items-center rounded-control font-semibold text-base text-text underline outline-none outline-focus focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-solid"
										href={source.url}
									>
										{source.title}
									</a>
								</li>
							))}
						</ul>
					</Stack>
					<Stack row>
						<BookmarkButton slug={slug} />
						<a className={QUIET_BUTTON} href={discussUrl(title)} rel="noreferrer" target="_blank">
							<MessagesSquareIcon aria-hidden className="size-4" />
							Discuss on GitHub
						</a>
					</Stack>
				</Stack>
			</div>
		</section>
	);
}
