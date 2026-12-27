"use client";

import { Radio, RadioGroup } from "@ui-sdk/react/radio";
import { Toggle } from "@ui-sdk/react/toggle";
import { SLOW_TIMES } from "@workspace/design-system/lib/slow-time";
import { cn } from "cn";
import {
	type CSSProperties,
	createContext,
	type ReactNode,
	useContext,
	useId,
	useState,
} from "react";

/**
 * A button of the bar, whatever it does. Yellow only under the pointer, like a choice button: one that is on has the
 * page's colours turned round.
 */
export const BAR_BUTTON =
	"inline-flex h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-control border-0 bg-transparent font-semibold text-sm text-text outline-none outline-focus transition duration-150 ease-out focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-solid motion-safe:active:scale-98 data-checked:bg-text data-checked:text-surface data-pressed:bg-text data-pressed:text-surface not-data-checked:not-data-pressed:hover:bg-action not-data-checked:not-data-pressed:hover:text-on-action md:text-base";

const SPEEDS = SLOW_TIMES.map((slower) => ({
	slower,
	name: slower === 1 ? "Real speed" : `${slower} times slower`,
}));

const SlowTime = createContext(1);

/**
 * How many times slower a Stand-in must wait: 1, 5 or 20, as chosen in the bar. Never divide a measured time by it:
 * the network doesn't slow down. An animation that explains something needs no hook: use `duration-explain`.
 */
export const useSlowTime = () => useContext(SlowTime);

type WithBottomBarProps = {
	/** The page. */
	children: ReactNode;
	/** The last button of the bar, which opens the list of questions. */
	find: ReactNode;
};

/** A Hands-on page with its tools: Slow time, X-ray and Find. X-ray and Slow time reach the page inside it only. */
export function WithBottomBar({ children, find }: WithBottomBarProps) {
	const [slower, setSlower] = useState(1);
	const [xray, setXray] = useState(false);

	return (
		<SlowTime value={slower}>
			<div
				className="flex flex-1 flex-col bg-page text-text"
				data-xray={xray ? "" : undefined}
				// React's type leaves out CSS variables, which it does set.
				style={{ "--slow": slower } as CSSProperties}
			>
				<div className="flex flex-1 flex-col">{children}</div>
				{/* Sticky, not fixed: at the end of the page it has a place of its own, so it hides nothing. */}
				<section
					aria-label="Page tools"
					className="pointer-events-none sticky bottom-0 z-20 flex justify-center p-2 md:p-4"
					data-bottom-bar
				>
					<div className="pointer-events-auto flex items-center rounded-panel border-2 border-quiet bg-surface p-1 md:gap-1">
						<SlowTimeChoice onChange={setSlower} slower={slower} />
						<Toggle
							className={cn(BAR_BUTTON, "px-2 md:px-4")}
							onPressedChange={setXray}
							pressed={xray}
						>
							X-ray
						</Toggle>
						{find}
					</div>
				</section>
			</div>
		</SlowTime>
	);
}

type SlowTimeChoiceProps = { slower: number; onChange: (slower: number) => void };

function SlowTimeChoice({ slower, onChange }: SlowTimeChoiceProps) {
	const label = useId();

	return (
		<div className="flex items-center gap-1 rounded-control bg-soft pl-2 md:pl-4">
			<span className="whitespace-nowrap text-quiet text-sm" id={label}>
				Slow time
			</span>
			<RadioGroup
				aria-labelledby={label}
				className="flex flex-row gap-0"
				onValueChange={(value) => onChange(Number(value))}
				value={String(slower)}
			>
				{SPEEDS.map((speed) => (
					<Radio
						aria-label={speed.name}
						className={cn(BAR_BUTTON, "w-10 md:w-12")}
						key={speed.slower}
						value={String(speed.slower)}
					>
						{speed.slower}×
					</Radio>
				))}
			</RadioGroup>
		</div>
	);
}
