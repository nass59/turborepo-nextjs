import type { ReactNode } from "react";
import type { ItemSlug } from "@/lib/baggage";

const DRAWINGS: Record<ItemSlug, ReactNode> = {
	rum: (
		<>
			<rect className="fill-dusk" height="8" width="12" x="44" y="12" />
			<path className="fill-soil" d="M38 86V48q0-8 7-12V18h10v18q7 4 7 12v38z" />
			<rect className="fill-wall" height="20" width="24" x="38" y="54" />
			<circle className="fill-sun" cx="50" cy="64" r="6" />
		</>
	),
	fish: (
		<>
			<path className="fill-none stroke-depth" d="M34 42V30h32v12" strokeWidth="5" />
			<rect className="fill-coral" height="34" rx="4" width="56" x="22" y="48" />
			<rect className="fill-wall" height="11" rx="4" width="64" x="18" y="40" />
			<path className="fill-wall" d="M32 67q13-13 27 0l9-7v14l-9-7q-14 13-27 0z" />
			<circle className="fill-depth" cx="41" cy="65" r="2" />
		</>
	),
	diving: (
		<>
			<path className="fill-none stroke-depth" d="M65 28V16M57 16h16" strokeWidth="5" />
			<rect className="fill-sun" height="58" rx="10" width="20" x="55" y="26" />
			<rect className="fill-wall" height="6" width="20" x="55" y="44" />
			<path className="fill-none stroke-depth" d="M18 26v34q0 10 12 10" strokeWidth="5" />
			<rect className="fill-coral" height="25" rx="10" width="38" x="20" y="44" />
			<rect className="fill-window" height="15" rx="6" width="28" x="25" y="49" />
		</>
	),
	wheelchair: (
		<>
			<path
				className="fill-none stroke-coral"
				d="M24 24h9v28h29l7 22h10"
				strokeLinejoin="round"
				strokeWidth="6"
			/>
			<rect className="fill-sun" height="9" rx="3" width="28" x="36" y="42" />
			<circle className="fill-none stroke-depth" cx="44" cy="63" r="19" strokeWidth="5" />
			<circle className="fill-depth" cx="44" cy="63" r="4" />
			<circle className="fill-depth" cx="69" cy="77" r="6" />
		</>
	),
	medicine: (
		<>
			<rect className="fill-depth" height="13" rx="3" width="32" x="34" y="18" />
			<rect className="fill-sun" height="50" rx="7" width="40" x="30" y="33" />
			<rect className="fill-wall" height="28" width="40" x="30" y="44" />
			<path className="fill-coral" d="M46 48h8v6h6v8h-6v6h-8v-6h-6v-8h6z" />
		</>
	),
	batteries: (
		<>
			<path className="fill-none stroke-wall" d="M50 24v-4q0-8 10-8h8" strokeWidth="5" />
			<rect className="fill-depth" height="60" rx="8" width="40" x="30" y="24" />
			<path className="fill-sun" d="M54 32L39 56h10l-4 18 17-25H51z" />
		</>
	),
	shells: (
		<>
			<path
				className="fill-none stroke-coral"
				d="M72 80V40M72 66L58 52V36M72 56l12-10V34"
				strokeLinecap="round"
				strokeLinejoin="round"
				strokeWidth="7"
			/>
			<path className="fill-rose" d="M38 82L16 62q2-20 22-20t22 20z" />
			<path
				className="fill-none stroke-wall"
				d="M38 80L25 50M38 80V45M38 80l13-30"
				strokeWidth="3"
			/>
			<rect className="fill-rose" height="7" rx="2" width="18" x="29" y="77" />
		</>
	),
	fireworks: (
		<>
			<path className="fill-none stroke-earth" d="M50 62v26" strokeWidth="5" />
			<rect className="fill-coral" height="36" width="20" x="40" y="34" />
			<path className="fill-wall" d="M40 44l20-6v9l-20 6zM40 60l20-6v9l-20 6z" />
			<path className="fill-sun" d="M34 35l16-22 16 22z" />
			<path
				className="fill-none stroke-sun"
				d="M24 38v14M17 45h14M77 42v14M70 49h14"
				strokeLinecap="round"
				strokeWidth="4"
			/>
		</>
	),
	gas: (
		<>
			<path
				className="fill-none stroke-depth"
				d="M50 44V32M34 30h32M37 30v-8M63 30v-8"
				strokeWidth="5"
			/>
			<path className="fill-sun" d="M30 84V54q0-12 12-12h16q12 0 12 12v30z" />
			<path className="fill-coral" d="M51 48q13 13 8 23-9 9-18 0-4-9 5-13 6-4 5-10z" />
		</>
	),
};

type ItemDrawingProps = {
	item: ItemSlug;
	/** Behind a "not allowed" sign. */
	refused?: boolean;
};

/** One thing a Passenger may pack. Decorative: the text beside it says what it is, and whether it can fly. */
export function ItemDrawing({ item, refused = false }: ItemDrawingProps) {
	return (
		<svg aria-hidden className="block size-24 shrink-0" viewBox="0 0 100 100">
			<circle className="fill-disc" cx="50" cy="50" r="48" />
			{refused && (
				<g className="fill-none stroke-refused" strokeWidth="6">
					<path d="M17 17l66 66" />
					<circle cx="50" cy="50" r="46" />
				</g>
			)}
			{DRAWINGS[item]}
		</svg>
	);
}
