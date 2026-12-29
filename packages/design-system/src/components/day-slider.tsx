"use client";

import { Slider, SliderControl, SliderThumb, SliderTrack } from "@ui-sdk/react/slider";

type DaySliderProps = {
	label: string;
	/** What to call 0, 1, 2 and so on, for people who don't see the colours. */
	names: readonly string[];
	/** An index in `names`, or between two. */
	value: number;
	onValueChange: (value: number) => void;
};

/** The time of day, on a track in the colours of the light. */
export function DaySlider({ label, names, value, onValueChange }: DaySliderProps) {
	return (
		<div className="flex h-13 items-center gap-3 rounded-full bg-float px-4 font-bold text-on-float text-sm md:px-6 md:text-base">
			<span aria-hidden className="whitespace-nowrap">
				{label}
			</span>
			<Slider
				className="w-20 min-w-0 md:w-48"
				format={(hour) => names[Math.round(hour)] ?? ""}
				max={names.length - 1}
				min={0}
				onValueChange={(next: number) => onValueChange(next)}
				step={0.05}
				thumbAlignment="edge"
				value={value}
			>
				<SliderControl className="h-11">
					<SliderTrack className="daytime h-3 rounded-full">
						<SliderThumb
							aria-label={label}
							className="size-7 cursor-grab rounded-full border-4 border-on-float bg-action outline-on-float has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-solid active:cursor-grabbing"
						/>
					</SliderTrack>
				</SliderControl>
			</Slider>
		</div>
	);
}
