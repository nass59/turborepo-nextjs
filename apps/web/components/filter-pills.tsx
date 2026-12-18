"use client";

import { Toggle, ToggleGroup } from "@ui-sdk/react/toggle";

type Props<T extends string> = {
	/** What the pills filter by, as in "Filter by Tag". */
	label: string;
	options: readonly T[];
	value: T[];
	onChange: (value: T[]) => void;
};

/** Pills that filter Experiments, by Tag or by Level; several can be pressed at once. */
export function FilterPills<T extends string>({ label, options, value, onChange }: Props<T>) {
	return (
		<ToggleGroup
			aria-label={`Filter by ${label}`}
			className="flex flex-wrap gap-1.5"
			multiple
			// The group only holds `options`, so every value it hands back is a T.
			onValueChange={(next) => onChange(next as T[])}
			value={value}
		>
			{options.map((option) => (
				<Toggle
					className="rounded-full border bg-background px-2.5 py-0.5 font-semibold text-muted-foreground text-xs transition-colors duration-150 ease-out outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-pressed:border-foreground data-pressed:bg-foreground data-pressed:text-background"
					key={option}
					value={option}
				>
					{option}
				</Toggle>
			))}
		</ToggleGroup>
	);
}
