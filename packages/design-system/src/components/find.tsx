"use client";

import {
	Command,
	CommandEmpty,
	CommandInput,
	CommandItem,
	CommandList,
} from "@ui-sdk/react/command";
import {
	Dialog,
	DialogBackdrop,
	DialogClose,
	DialogContent,
	DialogShortcut,
	DialogTitle,
	DialogTrigger,
} from "@ui-sdk/react/dialog";
import { Switch, SwitchThumb } from "@ui-sdk/react/switch";
import { BAR_BUTTON } from "@workspace/design-system/components/bottom-bar";
import { cn } from "cn";
import { useState } from "react";

export type Question = {
	/** The address that opens it. */
	path: string;
	title: string;
	topic: string;
	/** Other words that find it. */
	keywords: string[];
};

type FindProps = {
	questions: Question[];
	onOpen: (path: string) => void;
	/** Whether a question answers what the visitor typed. */
	matches: (item: { label?: string; keywords?: string[] }, query: string) => boolean;
	dark: boolean;
	onDarkChange: (dark: boolean) => void;
};

/** The bar's Find button, and what it opens: every question, and the theme switch. */
export function Find({ questions, onOpen, matches, dark, onDarkChange }: FindProps) {
	const [open, setOpen] = useState(false);

	return (
		<Dialog onOpenChange={setOpen} open={open}>
			<DialogTrigger className={cn(BAR_BUTTON, "px-2 md:px-4")} shortcut="mod+k">
				Find
				<DialogShortcut className="ml-2 hidden font-normal text-sm md:inline" />
			</DialogTrigger>
			<DialogBackdrop className="bg-page/80" />
			{/* Held by its top, or it would move each time the list gets shorter. */}
			<DialogContent className="top-4 mt-0 gap-4 rounded-panel border-2 border-quiet bg-surface p-4 text-text">
				<DialogTitle className="font-bold text-xl">Every question</DialogTitle>
				<Command
					className="w-full gap-2 rounded-none border-0 bg-transparent text-base text-text"
					filter={matches}
					onAction={(path) => {
						setOpen(false);
						onOpen(path);
					}}
				>
					<CommandInput
						aria-label="Search the questions"
						className="h-11 rounded-control border-2 border-quiet bg-surface px-3 text-base text-text placeholder:text-quiet focus-visible:border-focus"
						placeholder="Search by question or topic"
					/>
					<CommandEmpty className="not-empty:p-3 text-base text-quiet">
						No question has these words.
					</CommandEmpty>
					<CommandList className="max-h-80 p-0">
						{questions.map(({ path, title, topic, keywords }) => (
							<CommandItem
								className="cursor-pointer flex-col items-start gap-0 rounded-control px-3 py-2 data-highlighted:bg-action data-highlighted:text-on-action"
								key={path}
								keywords={[topic, ...keywords]}
								label={title}
								value={path}
							>
								<span className="font-semibold">{title}</span>
								<span className="text-sm">{topic}</span>
							</CommandItem>
						))}
					</CommandList>
				</Command>
				{/* Close comes last, so that the search field gets the focus when the list opens. */}
				<div className="flex items-center justify-between gap-4 border-line border-t pt-4">
					<label className="flex min-h-11 cursor-pointer items-center gap-3 text-base">
						<Switch
							checked={dark}
							className="h-8 w-12 shrink-0 rounded-full border-2 border-text bg-surface p-1 outline-none outline-focus focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-solid data-checked:border-text data-checked:bg-text"
							onCheckedChange={onDarkChange}
						>
							<SwitchThumb className="size-4 rounded-full bg-text data-checked:bg-surface" />
						</Switch>
						<span>
							Dark theme
							<span className="hidden text-quiet text-sm in-data-xray:block">
								X-ray looks the same in both themes.
							</span>
						</span>
					</label>
					<DialogClose className={cn(BAR_BUTTON, "px-4")}>Close</DialogClose>
				</div>
			</DialogContent>
		</Dialog>
	);
}
