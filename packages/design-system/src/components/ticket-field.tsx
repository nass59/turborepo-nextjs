"use client";

import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@ui-sdk/react/select";
import type { ReactNode } from "react";

/** One box to fill in on a ticket: what it is for, and what was typed. The whole box shows the focus. */
function Box({ label, children }: { label: string; children: ReactNode }) {
	return (
		<Field className="flex min-w-0 flex-col gap-1 bg-float px-4 py-3 font-ticket text-on-float has-focus-visible:outline-3 has-focus-visible:outline-on-float has-focus-visible:-outline-offset-4 has-focus-visible:outline-solid md:px-6">
			<FieldLabel className="font-normal text-on-float text-sm">{label}</FieldLabel>
			{children}
		</Field>
	);
}

/** `text-base` at least: iOS zooms into a field with smaller text. */
const TYPED =
	"h-11 w-full min-w-0 rounded-none border-0 bg-transparent p-0 text-left font-bold font-typed text-base text-on-float shadow-none outline-none md:text-xl";

type TicketTextProps = {
	label: string;
	placeholder: string;
	maxLength: number;
	value: string;
	onValueChange: (value: string) => void;
};

/** A box to write in. */
export function TicketText({ label, onValueChange, ...input }: TicketTextProps) {
	return (
		<Box label={label}>
			<Input
				{...input}
				autoComplete="off"
				className={`${TYPED} placeholder:text-on-float placeholder:opacity-70`}
				onValueChange={(next) => onValueChange(next)}
			/>
		</Box>
	);
}

type TicketChoiceProps<Value extends string> = {
	label: string;
	options: readonly { value: Value; label: string }[];
	value: Value;
	onValueChange: (value: Value) => void;
};

/** A box with a list to choose from. */
export function TicketChoice<Value extends string>({
	label,
	options,
	value,
	onValueChange,
}: TicketChoiceProps<Value>) {
	return (
		<Box label={label}>
			<Select
				items={[...options]}
				onValueChange={(next: string | null) => {
					const chosen = options.find((option) => option.value === next);

					if (chosen) {
						onValueChange(chosen.value);
					}
				}}
				value={value}
			>
				<SelectTrigger
					className={`${TYPED} flex cursor-pointer items-center justify-between gap-2`}
				>
					<SelectValue className="truncate" />
					<svg
						aria-hidden
						className="size-4 shrink-0 fill-none stroke-current"
						strokeWidth="2.5"
						viewBox="0 0 16 16"
					>
						<path d="m3 6 5 5 5-5" />
					</svg>
				</SelectTrigger>
				<SelectContent
					className="z-20 max-h-(--available-height) min-w-(--anchor-width) origin-(--transform-origin) overflow-y-auto rounded-control border-2 border-on-float bg-float p-1 font-typed text-on-float transition duration-150 ease-out data-starting-style:scale-98 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none"
					sideOffset={8}
				>
					{options.map((option) => (
						<SelectItem
							className="flex min-h-11 cursor-pointer items-center rounded-control px-3 font-bold text-base text-on-float outline-none data-highlighted:bg-action data-highlighted:text-on-action"
							key={option.value}
							value={option.value}
						>
							{option.label}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
		</Box>
	);
}
