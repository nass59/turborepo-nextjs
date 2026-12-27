"use client";

import { Tabs as TabsRoot, TabsList, TabsPanel, TabsTab } from "@ui-sdk/react/tabs";
import type { FixedLook } from "@workspace/design-system/lib/fixed-look";
import type { ReactNode } from "react";

type TabsProps<Value extends string> = FixedLook<{
	/** What the tabs choose between, for screen readers. */
	"aria-label": string;
	value: Value;
	onValueChange: (value: Value) => void;
	/** Two or three, with short names: they share one row, even on a phone. */
	tabs: { value: Value; name: string; content: ReactNode }[];
}>;

/**
 * Several views of one thing, shown one at a time. The arrow keys move between them. The hidden ones keep their state.
 * Not `hiddenUntilFound`: in ui-sdk 0.1.0-beta.24, a panel that had it stays hidden once its tab is selected.
 */
export function Tabs<Value extends string>({ tabs, onValueChange, ...props }: TabsProps<Value>) {
	return (
		<TabsRoot
			className="flex flex-col gap-6"
			onValueChange={(value) => value !== null && onValueChange(value)}
			value={props.value}
		>
			<TabsList
				aria-label={props["aria-label"]}
				className="grid auto-cols-fr grid-flow-col gap-1 rounded-control border-2 border-line p-1"
			>
				{tabs.map(({ value, name }) => (
					// h-auto and m-0 undo ui-sdk's default tab: one line high, and drawn over a line below it.
					// `aria-selected`: shadcn's `data-selected:` wants "true", and ui-sdk leaves the attribute empty.
					<TabsTab
						className="m-0 flex h-auto min-h-11 cursor-pointer items-center justify-center rounded-control border-0 px-1 py-1 text-center font-semibold text-sm text-text outline-none outline-focus transition duration-150 ease-out focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-solid aria-selected:bg-text aria-selected:text-surface not-aria-selected:hover:bg-action not-aria-selected:hover:text-on-action motion-safe:active:scale-98 md:px-4 md:text-base"
						key={value}
						value={value}
					>
						{name}
					</TabsTab>
				))}
			</TabsList>
			{tabs.map(({ value, content }) => (
				<TabsPanel
					className="rounded-control p-0 text-base outline-none outline-focus focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-solid"
					keepMounted
					key={value}
					value={value}
				>
					{content}
				</TabsPanel>
			))}
		</TabsRoot>
	);
}
