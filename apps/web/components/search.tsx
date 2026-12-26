"use client";

import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandGroupLabel,
	CommandInput,
	CommandItem,
	CommandList,
} from "@ui-sdk/react/command";
import {
	Dialog,
	DialogBackdrop,
	DialogContent,
	DialogShortcut,
	DialogTitle,
	DialogTrigger,
} from "@ui-sdk/react/dialog";
import { SearchIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { type ExperimentLink, matchesSearch } from "@/lib/navigation";

const item = "flex cursor-pointer items-baseline justify-between gap-3";

export function Search({ experiments }: { experiments: ExperimentLink[] }) {
	const router = useRouter();
	const [open, setOpen] = useState(false);

	return (
		<Dialog onOpenChange={setOpen} open={open}>
			<DialogTrigger
				className="flex h-8 items-center gap-2 rounded-full border bg-background pr-1.5 pl-3 text-muted-foreground text-sm outline-none transition-colors duration-150 ease-out hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring sm:w-64"
				shortcut="mod+k"
			>
				<SearchIcon aria-hidden className="size-4" />
				<span className="sr-only sm:not-sr-only">Search Experiments…</span>
				<DialogShortcut className="ml-auto hidden rounded-sm bg-muted px-1.5 font-medium text-xs sm:inline" />
			</DialogTrigger>
			<DialogBackdrop />
			<DialogContent className="top-[12vh] mt-0 w-[min(36rem,calc(100%-2rem))] gap-0 p-0">
				<DialogTitle className="sr-only">Search Experiments</DialogTitle>
				<Command
					className="w-full rounded-none border-0"
					filter={matchesSearch}
					onAction={(value) => {
						setOpen(false);
						// An Experiment's value is its slug; a Step's is already its address, "<slug>/<n>".
						router.push(experiments.find((e) => e.slug === value)?.path ?? `/${value}`);
					}}
				>
					<div>
						<SearchIcon aria-hidden />
						<CommandInput
							aria-label="Search Experiments, topics, Tags and Steps"
							placeholder="Search Experiments, topics and Steps…"
						/>
					</div>
					<CommandEmpty>No results.</CommandEmpty>
					<CommandList className="max-h-80">
						<CommandGroup>
							<CommandGroupLabel>Experiments</CommandGroupLabel>
							{experiments.map((e) => (
								<CommandItem
									className={item}
									key={e.slug}
									keywords={[e.topic, e.formerTitle ?? "", ...e.tags]}
									label={e.title}
									value={e.slug}
								>
									{e.title}
									<span className="shrink-0 font-mono text-muted-foreground text-xs">
										{e.topic}
									</span>
								</CommandItem>
							))}
						</CommandGroup>
						<CommandGroup>
							<CommandGroupLabel>Steps</CommandGroupLabel>
							{experiments.flatMap((e) =>
								e.steps.map((title, i) => (
									<CommandItem
										className={item}
										key={`${e.slug}/${i + 1}`}
										keywords={[e.title, ...e.tags]}
										label={title}
										value={`${e.slug}/${i + 1}`}
									>
										{title}
										<span className="shrink-0 text-muted-foreground text-xs">
											{e.title} · Step {i + 1}
										</span>
									</CommandItem>
								)),
							)}
						</CommandGroup>
					</CommandList>
				</Command>
			</DialogContent>
		</Dialog>
	);
}
