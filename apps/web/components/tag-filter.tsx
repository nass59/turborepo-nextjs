"use client";

import { Toggle, ToggleGroup } from "@ui-sdk/react/toggle";

type Props = { tags: string[]; value: string[]; onChange: (tags: string[]) => void };

/** Pills that filter Experiments by Tag; several can be pressed at once. */
export function TagFilter({ tags, value, onChange }: Props) {
	return (
		<ToggleGroup
			aria-label="Filter by Tag"
			className="flex flex-wrap gap-1.5"
			multiple
			onValueChange={onChange}
			value={value}
		>
			{tags.map((tag) => (
				<Toggle
					className="rounded-full border bg-background px-2.5 py-0.5 font-semibold text-muted-foreground text-xs transition-colors duration-150 ease-out outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-pressed:border-foreground data-pressed:bg-foreground data-pressed:text-background"
					key={tag}
					value={tag}
				>
					{tag}
				</Toggle>
			))}
		</ToggleGroup>
	);
}
