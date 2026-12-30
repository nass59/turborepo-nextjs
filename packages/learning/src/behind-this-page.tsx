"use client";

import { SidePanelButton } from "@workspace/design-system/components/side-panel-button";
import { usePathname } from "next/navigation";
import { type ComponentType, lazy, Suspense, useEffect, useState } from "react";
import { isInStory } from "./addresses";
import type { ChapterPanelProps } from "./chapter-panel";
import { StoryLink } from "./story-link";

/** Its scripts didn't load, such as after a new version of the site: the same Chapters are in the Story. */
function StoryInstead({ open, onOpenChange }: ChapterPanelProps) {
	useEffect(() => {
		if (open) {
			// Closed first: Back can show this page as it was left, and its button must still work.
			onOpenChange(false);
			location.assign("/story");
		}
	}, [open, onOpenChange]);

	return null;
}

const ChapterPanel = lazy<ComponentType<ChapterPanelProps>>(() =>
	import("./chapter-panel").catch((error: unknown) => {
		console.warn("The panel could not load", error);

		return { default: StoryInstead };
	}),
);

/**
 * A small button that opens the Chapters about the current page. Without a Chapter, there is no button. The panel is
 * 60 kB of scripts, so it loads when someone reaches for the button.
 */
export function BehindThisPage() {
	const path = usePathname();
	const [isWanted, setIsWanted] = useState(false);
	const [isOpen, setIsOpen] = useState(false);

	if (!isInStory(path)) {
		return null;
	}

	return (
		<>
			<SidePanelButton
				aria-expanded={isOpen}
				onClick={() => {
					setIsWanted(true);
					setIsOpen(true);
				}}
				onFocus={() => setIsWanted(true)}
				onPointerEnter={() => setIsWanted(true)}
			>
				Behind this page
			</SidePanelButton>
			{isWanted && (
				<Suspense>
					<ChapterPanel onOpenChange={setIsOpen} open={isOpen} path={path} />
				</Suspense>
			)}
		</>
	);
}

/** The way to the Story from every other page: the airline's own menus can't lead there. */
export function StoryInvitation() {
	if (usePathname() === "/story") {
		return null;
	}

	return (
		<p className="mt-12 text-center text-sm">
			<StoryLink href="/story">How this site is built</StoryLink>
		</p>
	);
}
