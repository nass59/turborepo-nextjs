"use client";

import { Toggle } from "@ui-sdk/react/toggle";
import { BookmarkIcon } from "lucide-react";
import { cn } from "@workspace/design-system/lib/utils";
import { toggleBookmark, updateVisitor, useVisitor } from "@/lib/visitor";
import { QUIET_BUTTON } from "./quiet-button";

/** Keeps the Experiment in this browser's bookmarks, or takes it out. */
export function BookmarkButton({ slug }: { slug: string }) {
	const bookmarked = useVisitor().bookmarks.includes(slug);

	return (
		<Toggle
			className={cn(QUIET_BUTTON, "group")}
			onPressedChange={() => updateVisitor((visitor) => toggleBookmark(visitor, slug))}
			pressed={bookmarked}
		>
			<BookmarkIcon aria-hidden className="size-4 group-data-pressed:fill-current" />
			Bookmark
		</Toggle>
	);
}
