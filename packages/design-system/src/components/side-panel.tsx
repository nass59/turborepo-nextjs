"use client";

import {
	Drawer,
	DrawerBackdrop,
	DrawerClose,
	DrawerContent,
	DrawerTitle,
} from "@ui-sdk/react/drawer";
import { type MouseEvent, type ReactNode } from "react";

type SidePanelProps = {
	title: string;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	children: ReactNode;
};

/** A panel that slides over the page from the right. A `SidePanelButton` opens it. */
export function SidePanel({ title, open, onOpenChange, children }: SidePanelProps) {
	/** Next.js keeps the page it leaves: without this, Back would show the panel still open. */
	function closeOnLink({ target, metaKey, ctrlKey, shiftKey, altKey }: MouseEvent) {
		if (metaKey || ctrlKey || shiftKey || altKey) {
			return;
		}

		if (target instanceof Element && target.closest("a")) {
			onOpenChange(false);
		}
	}

	return (
		<Drawer onOpenChange={(next) => onOpenChange(next)} open={open} side="right">
			<DrawerBackdrop className="bg-depth/60" />
			<DrawerContent
				className="flex h-dvh w-full max-w-lg flex-col rounded-none border-0 bg-page p-0 text-text"
				initialFocus="content"
			>
				<div className="flex items-center justify-between gap-4 border-line border-b px-4 py-3 md:px-6">
					<DrawerTitle className="font-bold text-lg">{title}</DrawerTitle>
					<DrawerClose className="h-auto min-h-11 cursor-pointer rounded-control border-2 border-quiet bg-surface px-4 font-semibold text-sm text-text hover:bg-soft outline-none outline-focus focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-solid">
						Close
					</DrawerClose>
				</div>
				<div className="min-h-0 flex-1 overflow-y-auto px-4 py-6 md:px-6" onClick={closeOnLink}>
					{children}
				</div>
			</DrawerContent>
		</Drawer>
	);
}
