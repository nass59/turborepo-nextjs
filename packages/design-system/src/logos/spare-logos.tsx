import { type ReactNode, useId } from "react";
import { Blades, PLANE, TakingOff, Wings } from "@workspace/design-system/logos/airline-logo";
import {
	CREAM,
	INK,
	Letters,
	NAVY,
	PlaneMark,
	RED,
	SUN,
} from "@workspace/design-system/logos/parts";
import { SPARE_LETTERS } from "@workspace/design-system/lib/spare-logo-letters";

// The proposals that were liked but not chosen, kept to use elsewhere. Storybook shows them; no page loads them.

const ON_SEA: [string, number][] = [[NAVY, 13]];

const FIN = "M4 56 25 9Q28 3 35 3H50Q56 3 55 9L49 56z";

/** A palm that stands on its point. One colour: it is seen against the light. */
function PalmMark({
	x,
	y,
	size = 1,
	colour,
	turn = 0,
}: {
	x: number;
	y: number;
	size?: number;
	colour: string;
	turn?: number;
}) {
	return (
		<g transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
			<path d="M0 0q8-24 2-48" fill="none" stroke={colour} strokeWidth="5" />
			<path
				d="M2-48q-14-18-34-4 18-4 34 6zM2-48q16-18 34-2-18-4-34 4zM2-48q-4-22 12-30-2 16-10 30zM2-46q-24-2-30 20 14-16 32-16zM2-46q24 0 28 22-12-16-30-18zM2-48q-16-20-22-20 18-2 24 18z"
				fill={colour}
			/>
		</g>
	);
}

function Hibiscus({
	x,
	y,
	size = 1,
	turn = 0,
	colour,
	deep,
}: {
	x: number;
	y: number;
	size?: number;
	turn?: number;
	colour: string;
	deep: string;
}) {
	const petals = [0, 72, 144, 216, 288];
	const petal = "M0 0C-15-9-31-30-22-45-17-54-8-50-3-55 3-58 7-51 14-51 27-49 29-28 0 0z";

	return (
		<g strokeLinejoin="round" transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
			{petals.map((at) => (
				<path
					d={petal}
					fill={NAVY}
					key={at}
					stroke={NAVY}
					strokeWidth="10"
					transform={`rotate(${at})`}
				/>
			))}
			{petals.map((at) => (
				<g key={at} transform={`rotate(${at})`}>
					<path d={petal} fill={colour} stroke={deep} strokeWidth="2" />
					<path
						d="M0-6Q-5-24-9-38M0-6Q0-26 0-43M0-6Q6-24 11-36"
						fill="none"
						stroke={deep}
						strokeLinecap="round"
						strokeWidth="2.500"
					/>
				</g>
			))}
			<circle fill={deep} r="9" />
			<path d="M0 0Q14-10 24-28" fill="none" stroke={SUN} strokeLinecap="round" strokeWidth="5" />
			{[
				[24, -30],
				[18, -29],
				[28, -24],
				[17, -20],
				[24, -18],
			].map(([cx, cy]) => (
				<circle cx={cx} cy={cy} fill={SUN} key={`${cx},${cy}`} r="3.500" />
			))}
		</g>
	);
}

type Spare = { name: string; box: string; draw: (props: { id: string }) => ReactNode };

export const SPARE_LOGOS: Spare[] = [
	{
		name: "The Tamarinds: a wave",
		box: "-60 -190 700 270",
		draw: ({ id }) => {
			const water =
				"M-46 34C110 74 340 74 450 50 556 26 606-46 586-112 570-160 512-168 484-134 516-142 538-122 536-92 532-44 484-6 410 10 280 36 100 42-46 34z";

			return (
				<>
					<linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
						<stop offset="0" stopColor={CREAM} />
						<stop offset="0.550" stopColor={CREAM} />
						<stop offset="1" stopColor="#ffd166" />
					</linearGradient>
					<circle cx="246" cy="-62" fill={SUN} r="92" stroke={NAVY} strokeWidth="8" />
					<path d={water} fill={NAVY} stroke={NAVY} strokeLinejoin="round" strokeWidth="20" />
					<path d={water} fill="#1fa3ba" stroke={CREAM} strokeLinejoin="round" strokeWidth="6" />
					<g fill="none" stroke="#86e4d3" strokeLinecap="round" strokeWidth="6">
						<path d="M70 52Q300 66 436 36 552 8 570-84" />
						<path d="M300 40Q410 36 480 2 540-30 552-90" />
					</g>
					<g fill={CREAM}>
						<circle cx="486" cy="-136" r="13" />
						<circle cx="506" cy="-150" r="15" />
						<circle cx="530" cy="-156" r="16" />
						<circle cx="555" cy="-150" r="13" />
						<circle cx="470" cy="-122" r="8" />
						<circle cx="455" cy="-134" r="5" />
						<circle cx="462" cy="-104" r="5" />
					</g>
					<Letters
						depth={{ x: 7, y: 19, colour: RED }}
						edges={[
							[NAVY, 24],
							[CREAM, 1],
						]}
						fill={`url(#${id})`}
						letters={SPARE_LETTERS.wave}
					/>
					<PlaneMark size={0.6} turn={-20} x={398} y={-152} />
				</>
			);
		},
	},
	{
		name: "The Tamarinds: hibiscus",
		box: "-64 -148 680 212",
		draw: ({ id }) => (
			<>
				<linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
					<stop offset="0" stopColor="#ffe08a" />
					<stop offset="0.500" stopColor="#ffb03c" />
					<stop offset="1" stopColor="#f0603f" />
				</linearGradient>
				<path
					d="M150-104Q210-150 262-116T330-96Q300-150 380-124T500-118"
					fill="none"
					stroke={CREAM}
					strokeDasharray="2 15"
					strokeLinecap="round"
					strokeWidth="7"
				/>
				<Hibiscus colour="#f7a1c4" deep="#d9467e" size={0.9} turn={20} x={-10} y={-84} />
				<Hibiscus colour={CREAM} deep="#ff8a73" size={0.62} turn={-30} x={-22} y={2} />
				<Letters
					depth={{ x: 5, y: 10, colour: "#8f2f4f" }}
					edges={[
						[NAVY, 25],
						[CREAM, 9],
					]}
					fill={`url(#${id})`}
					letters={SPARE_LETTERS.hibiscus}
				/>
				<Hibiscus colour="#ff6f5e" deep="#a8263a" size={0.78} turn={-14} x={562} y={10} />
				<Hibiscus colour="#f7a1c4" deep="#d9467e" size={0.48} turn={34} x={516} y={44} />
				<PlaneMark size={0.56} turn={-10} x={548} y={-114} />
			</>
		),
	},
	{
		name: "The Tamarinds: a sticker",
		box: "-24 -268 736 446",
		draw: ({ id }) => (
			<>
				<g transform="translate(42 0)">
					<clipPath id={`${id}c`}>
						<circle cx="300" cy="-42" r="176" />
					</clipPath>
					<circle cx="300" cy="-42" fill={NAVY} r="208" />
					<circle cx="300" cy="-42" fill={CREAM} r="199" />
					<circle cx="300" cy="-42" fill={NAVY} r="183" />
					<g clipPath={`url(#${id}c)`}>
						<path d="M100-240H500V40H100z" fill="#ff8a5c" />
						{Array.from({ length: 12 }, (_, i) => (
							<path
								d="M300-20L280-300H320z"
								fill="#ffb27a"
								key={i}
								transform={`rotate(${i * 30 + 15} 300 -20)`}
							/>
						))}
						<circle cx="300" cy="-62" fill={SUN} r="88" />
						<path d="M100 20H500V160H100z" fill="#1fa3ba" />
						<path d="M170 24Q300-52 430 24z" fill="#ffe3a6" />
						<PalmMark colour="#1c6b43" size={2.5} turn={-9} x={262} y={0} />
						<PalmMark colour="#2e8b57" size={1.9} turn={12} x={340} y={4} />
						<g fill="none" stroke="#86e4d3" strokeLinecap="round" strokeWidth="6">
							<path d="M150 96H220M250 88H350M380 98H440M200 114H300M330 116H390" />
						</g>
					</g>
				</g>
				<Letters
					depth={{ x: 0, y: 22, colour: RED }}
					edges={[
						[NAVY, 27],
						[CREAM, 2],
					]}
					fill={CREAM}
					letters={SPARE_LETTERS.sticker}
				/>
				<path
					d="M128-140Q170-240 292-258T460-216"
					fill="none"
					stroke={CREAM}
					strokeDasharray="2 16"
					strokeLinecap="round"
					strokeWidth="8"
				/>
				<PlaneMark size={0.85} turn={22} x={520} y={-170} />
			</>
		),
	},
	{
		name: "Fly between: handwriting",
		box: "-10 -220 820 100",
		draw: () => (
			<>
				<Letters
					depth={{ x: 1, y: 4, colour: NAVY, edge: 13 }}
					edges={ON_SEA}
					fill={CREAM}
					letters={SPARE_LETTERS["lead-script"]}
				/>
				<PlaneMark size={0.66} turn={-20} x={732} y={-142} />
			</>
		),
	},
	{
		name: "Fly between: an arch",
		box: "-10 -220 820 100",
		draw: () => (
			<>
				<Letters
					depth={{ x: 0, y: 5, colour: NAVY, edge: 13 }}
					edges={ON_SEA}
					fill={SUN}
					letters={SPARE_LETTERS["lead-arch"]}
				/>
				<PlaneMark size={0.66} turn={-20} x={732} y={-142} />
			</>
		),
	},
	{
		name: "The starter line: a ribbon",
		box: "110 10 560 90",
		draw: () => (
			<g strokeLinejoin="round">
				<path d="M132 40H196V86H132L150 63z" fill="#b5331f" stroke={NAVY} strokeWidth="6" />
				<path d="M652 40H588V86H652L634 63z" fill="#b5331f" stroke={NAVY} strokeWidth="6" />
				<path d="M164 28H620V76H164z" fill={RED} stroke={NAVY} strokeWidth="6" />
				<path d="M172 34.500H612M172 69.500H612" stroke={CREAM} strokeWidth="2" />
				<path d={SPARE_LETTERS["line-ribbon"].join("")} fill={CREAM} />
			</g>
		),
	},
	{
		name: "The starter line: a smile",
		box: "60 20 670 80",
		draw: () => (
			<Letters
				depth={{ x: 0, y: 5, colour: NAVY, edge: 13 }}
				edges={ON_SEA}
				fill={SUN}
				letters={SPARE_LETTERS["line-smile"]}
			/>
		),
	},
	{
		name: "The airline: a tail fin",
		box: "0 0 356 60",
		draw: ({ id }) => (
			<>
				<clipPath id={id}>
					<path d={FIN} />
				</clipPath>
				<path d={FIN} fill="currentColor" />
				<g clipPath={`url(#${id})`}>
					<path d="M0 44 60 20V31L0 55z" fill={RED} />
					<path d="M0 55 60 31V39L0 63z" fill={SUN} />
				</g>
				<path d={SPARE_LETTERS["brand-fin"].join("")} fill="currentColor" />
			</>
		),
	},
	{
		name: "The airline: a luggage tag",
		box: "0 0 334 60",
		draw: () => (
			<>
				<path
					d="M20 30C6 30 4 12 16 8"
					fill="none"
					stroke="currentColor"
					strokeLinecap="round"
					strokeWidth="3"
				/>
				<path
					d="M30 8H318Q328 8 328 18V44Q328 54 318 54H30L14 41V21z"
					fill={CREAM}
					stroke={INK}
					strokeLinejoin="round"
					strokeWidth="3"
				/>
				<circle cx="30" cy="31" fill={INK} r="4.500" />
				<path
					d="M288 9.500H318Q326.500 9.500 326.500 18V44Q326.500 52.500 318 52.500H288z"
					fill={RED}
				/>
				<path d={PLANE} fill={CREAM} transform="translate(307 31) rotate(45)" />
				<path d={SPARE_LETTERS["brand-tag"].join("")} fill={INK} />
			</>
		),
	},
	{
		name: "The airline: two flights that cross",
		box: "0 0 298 60",
		draw: () => (
			<>
				<path d={SPARE_LETTERS["brand-cross-a"].join("")} fill="currentColor" />
				{/* The "X" is two flights that cross. */}
				<path d="M84 17 116 46" stroke="currentColor" strokeWidth="11" />
				<path d="M82 48 121 14" stroke={RED} strokeWidth="9" />
				<path d={PLANE} fill={RED} transform="translate(127 9) rotate(49) scale(0.8)" />
				<path d={SPARE_LETTERS["brand-cross-b"].join("")} fill="currentColor" />
				<path d={SPARE_LETTERS["brand-cross-c"].join("")} fill="currentColor" />
			</>
		),
	},
	{
		name: "The airline's badge: a turbine",
		box: "112 0 132 60",
		draw: () => (
			<Wings>
				<circle fill={INK} r="26" />
				<Blades inner={15} outer={24.5} />
				<path d={PLANE} fill={CREAM} transform="rotate(45) scale(0.95)" />
			</Wings>
		),
	},
	{
		name: "The airline's badge: a takeoff",
		box: "112 0 132 60",
		draw: () => (
			<Wings>
				<circle fill={RED} r="25" />
				<circle fill="none" r="21.500" stroke={CREAM} strokeWidth="1.500" />
				<TakingOff colour={CREAM} plane={SUN} />
			</Wings>
		),
	},
	{
		name: "The airline's badge: a propeller",
		box: "112 0 132 60",
		draw: () => (
			<Wings>
				<circle fill={INK} r="26" />
				<circle fill="none" r="23" stroke={SUN} strokeWidth="2.500" />
				{[0, 120, 240].map((turn) => (
					<path
						d="M-3-6C-7-14-5-20 1-21 5-19 5-12 3-6z"
						fill={CREAM}
						key={turn}
						transform={`rotate(${turn})`}
					/>
				))}
				<circle fill={RED} r="9.500" stroke={INK} strokeWidth="2" />
				<path
					d="M-3.500 4V-4L3.500 4V-4"
					fill="none"
					stroke={CREAM}
					strokeLinejoin="bevel"
					strokeWidth="2.400"
				/>
			</Wings>
		),
	},
];

export function SpareLogo({ box, draw }: Spare) {
	const id = useId();

	return (
		<svg aria-hidden className="block h-auto w-full overflow-visible" viewBox={box}>
			{draw({ id })}
		</svg>
	);
}
