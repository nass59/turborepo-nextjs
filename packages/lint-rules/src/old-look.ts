import { existsSync } from "node:fs";
import { join } from "node:path";

// Which files don't follow the design rules (ADR 0020), and why. Everything else does, new files included.

/**
 * Files that need values of their own. Each has a reason; a page or a component of the Hands-on look never does.
 */
export const FREE_VALUES: { files: string; reason: string }[] = [
	{
		files: "experiments/*/demo/**",
		reason: "An app of its own, with its own plain CSS: a Run executes it, the site never shows it",
	},
	{
		files: "apps/web/app/(site)/factory/scene.tsx",
		reason: "An isometric drawing: its measures are coordinates, and its classes come from iso-kit",
	},
	{
		files: "experiments/the-photo-that-flies/visualization.tsx",
		reason: "Draws a photo, in the colours of the photo",
	},
	{
		files: "experiments/the-static-shell/visualization.tsx",
		reason: "An isometric drawing: the label on its yellow sign is dark in both themes",
	},
	{
		files: "packages/lint-rules/src/**",
		reason: "The rules' own examples of what is wrong",
	},
];

/** How many files {@link OLD_LOOK} holds. Lower it with each file that leaves; never raise it. */
const OLD_LOOK_COUNT = 40;

/**
 * Files written for the old look. The list only gets shorter: a file leaves it when it is converted or deleted.
 * They still can't use Tailwind's own colours, which no longer exist.
 */
export const OLD_LOOK = [
	"apps/web/app/(site)/(home)/brand-logo.tsx",
	"apps/web/app/(site)/(home)/factory-band.tsx",
	"apps/web/app/(site)/(home)/factory-window.tsx",
	"apps/web/app/(site)/(home)/live-window.tsx",
	"apps/web/app/(site)/(home)/page.tsx",
	"apps/web/app/(site)/(home)/stack-tally.tsx",
	"apps/web/app/(site)/[experiment]/experiment-view.tsx",
	"apps/web/app/(site)/error.tsx",
	"apps/web/app/(site)/experiments/page.tsx",
	"apps/web/app/(site)/factory/page.tsx",
	"apps/web/app/(site)/not-found.tsx",
	"apps/web/components/a11y-skip-link.tsx",
	"apps/web/components/experiment-cards.tsx",
	"apps/web/components/filter-pills.tsx",
	"apps/web/components/footer.tsx",
	"apps/web/components/inline.tsx",
	"apps/web/components/search.tsx",
	"apps/web/components/sidebar.tsx",
	"apps/web/components/tailwind-indicator.tsx",
	"apps/web/components/theme-toggle.tsx",
	"apps/web/components/top-bar.tsx",
	"experiments/after-the-response/swimlane.tsx",
	"experiments/after-the-response/visualization.tsx",
	"experiments/before-you-click/visualization.tsx",
	"experiments/hidden-not-gone/activity-tree.tsx",
	"experiments/hidden-not-gone/visualization.tsx",
	"experiments/read-your-own-writes/swimlane.tsx",
	"experiments/read-your-own-writes/visualization.tsx",
	"experiments/same-answer-less-cpu/route-compare.tsx",
	"experiments/same-answer-less-cpu/visualization.tsx",
	"experiments/score-first-check-later/swimlane.tsx",
	"experiments/score-first-check-later/visualization.tsx",
	"experiments/the-0-2-s-build/task-table.tsx",
	"experiments/the-0-2-s-build/visualization.tsx",
	"experiments/the-static-shell/swimlane.tsx",
	"experiments/token-by-token/swimlane.tsx",
	"experiments/token-by-token/visualization.tsx",
	"packages/design-system/src/components/behind-the-scene.tsx",
	"packages/design-system/src/components/scene-text.tsx",
	"packages/design-system/src/components/view-switch.tsx",
];

/** Why the list is wrong, if it is. `root` is the repository's folder. O(n) in files. */
export function oldLookProblems(root: string, files = OLD_LOOK, count = OLD_LOOK_COUNT): string[] {
	const problems = files
		.filter((file) => !existsSync(join(root, file)))
		.map((file) => `${file} is gone: remove it from OLD_LOOK`);

	if (files.length > count) {
		problems.push(
			`OLD_LOOK has ${files.length} files, more than ${count}: new code follows docs/agents/design-rules.md`,
		);
	}

	if (files.length < count) {
		problems.push(
			`OLD_LOOK got shorter: lower OLD_LOOK_COUNT to ${files.length}, so it can't grow back`,
		);
	}

	return problems;
}

/** A path or a glob, with the brackets of Next.js folders taken literally: a glob gives them a meaning. */
export const exactly = (path: string) => path.replace(/[[\]()]/g, "\\$&");
