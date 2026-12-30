import { type ReactNode, useId } from "react";
import { LETTERS } from "@workspace/design-system/lib/logo-letters";
import { CREAM, INK, Letters, NAVY, RED, SUN } from "@workspace/design-system/logos/parts";

type Draw = (props: { full: boolean; id: string }) => ReactNode;

const ISLA = LETTERS["isla-perdida"].slice(0, 4);
const PERDIDA = LETTERS["isla-perdida"].slice(4);

function Star({ x, y, size }: { x: number; y: number; size: number }) {
	return (
		<path
			d="M0-10Q1.500-1.500 10 0 1.500 1.500 0 10-1.500 1.500-10 0-1.500-1.500 0-10z"
			transform={`translate(${x} ${y}) scale(${size})`}
		/>
	);
}

const HOUSE_PAINTS = [
	RED,
	SUN,
	"#7ed8c3",
	"#f7a1c4",
	"#fff3dc",
	"#ff8a73",
	SUN,
	"#7ed8c3",
	"#f7a1c4",
];

function Windows({ x, y, rows }: { x: number; y: number; rows: number }) {
	return Array.from({ length: rows }, (_, i) => (
		<path className="fill-window" d={`M${x} ${y + i * 17}h7v9h-7z`} key={i} />
	));
}

const DRAWINGS = {
	maravelle: {
		box: "-10 -86 502 112",
		full: "-14 -122 510 150",
		draw: ({ full }) => (
			<>
				<Letters
					depth={{ x: 4, y: 8, colour: INK, edge: 8 }}
					edges={[
						[CREAM, 17],
						[INK, 8],
					]}
					fill={(i) => HOUSE_PAINTS[i] ?? CREAM}
					letters={LETTERS.maravelle}
				/>
				{full && (
					<>
						<g fill={RED} stroke={INK} strokeLinejoin="round" strokeWidth="4">
							<path d="M361-70l16-24 17 22z" />
							<path d="M392-68l19-25 15 27z" />
						</g>
						<Windows rows={3} x={374} y={-58} />
						<Windows rows={3} x={407} y={-58} />
						<Windows rows={2} x={12} y={-32} />
						<Windows rows={2} x={73} y={-30} />
						<path
							d="M10-88Q90-62 170-84T361-92"
							fill="none"
							stroke={CREAM}
							strokeLinecap="round"
							strokeWidth="3"
						/>
						{[
							[45, -78, SUN],
							[90, -75, RED],
							[135, -78, CREAM],
							[205, -90, SUN],
							[250, -96, "#f7a1c4"],
							[300, -99, SUN],
						].map(([x, y, colour]) => (
							<circle
								className="logo-glow"
								cx={x}
								cy={Number(y) + 6}
								fill={String(colour)}
								key={x}
								r="6"
								stroke={INK}
								strokeWidth="2.500"
							/>
						))}
					</>
				)}
			</>
		),
	},
	soleya: {
		box: "-14 -82 592 122",
		full: "-20 -150 606 218",
		draw: ({ full, id }) => (
			<>
				<linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
					<stop offset="0" stopColor="#ffe08a" />
					<stop offset="0.500" stopColor={SUN} />
					<stop offset="1" stopColor="#ff8a5c" />
				</linearGradient>
				{full && (
					<>
						<g className="logo-glow" stroke={SUN} strokeLinecap="round" strokeWidth="7">
							{[-72, -48, -24, 0, 24, 48, 72].map((turn) => (
								<path d="M275-116V-134" key={turn} transform={`rotate(${turn} 275 -20)`} />
							))}
						</g>
						<circle cx="275" cy="-20" fill={RED} r="84" stroke={CREAM} strokeWidth="6" />
					</>
				)}
				<Letters
					depth={{ x: 0, y: 8, colour: "#147a92" }}
					edges={[
						["#147a92", 17],
						[CREAM, 9],
					]}
					fill={`url(#${id})`}
					letters={LETTERS.soleya}
				/>
				{full && (
					<g fill="none" strokeLinecap="round" strokeWidth="6">
						<path d="M20 36q18-10 36 0t36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0" stroke={CREAM} />
						<path d="M110 52q18-10 36 0t36 0 36 0 36 0 36 0 36 0 36 0" stroke="#86e4d3" />
						<path d="M480 38q18-10 36 0t36 0" stroke={CREAM} />
					</g>
				)}
			</>
		),
	},
	montalba: {
		box: "-16 -114 716 138",
		full: "-20 -172 726 200",
		draw: ({ full, id }) => (
			<>
				<linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
					<stop offset="0" stopColor="#8fd06b" />
					<stop offset="1" stopColor="#2e8b57" />
				</linearGradient>
				{full && (
					<g fill={CREAM} opacity="0.900">
						<circle cx="70" cy="-122" r="13" />
						<circle cx="88" cy="-138" r="17" />
						<circle cx="112" cy="-150" r="14" />
						<circle cx="134" cy="-158" r="9" />
					</g>
				)}
				<Letters
					depth={{ x: 5, y: 9, colour: "#123f2c" }}
					edges={[
						["#123f2c", 20],
						[CREAM, 10],
					]}
					fill={`url(#${id})`}
					letters={LETTERS.montalba}
				/>
				<clipPath id={`${id}m`}>
					<path d={LETTERS.montalba[0]} />
				</clipPath>
				<clipPath id={`${id}l`}>
					<path d={LETTERS.montalba[5]} />
				</clipPath>
				<g className={full ? "logo-glow" : undefined} clipPath={`url(#${id}m)`}>
					<path
						d="M0-110H140V-84L128-78 122-60 114-74 104-70 97-50 88-66 78-44 70-26 62-46 52-66 45-52 36-70 26-62 18-76 0-82z"
						fill="#ff7043"
					/>
					<path d="M0-110H140V-94L112-86 98-72 84-82 70-52 56-82 44-74 28-88 0-94z" fill={SUN} />
				</g>
				{full && (
					<g clipPath={`url(#${id}l)`}>
						<path d="M471-90h9v95h-9z" fill="#d8f8f4" />
						<path
							className="logo-fall"
							d="M475.500-88v92"
							stroke="#35b6c6"
							strokeDasharray="14 10"
							strokeWidth="2.500"
						/>
					</g>
				)}
				{full && (
					<g fill={CREAM}>
						<circle cx="467" cy="4" r="5" />
						<circle cx="475.500" cy="6" r="6" />
						<circle cx="484" cy="4" r="5" />
					</g>
				)}
			</>
		),
	},
	"brisa-cay": {
		box: "-14 -132 458 156",
		full: "-46 -136 520 176",
		draw: ({ full }) => {
			const letters = LETTERS["brisa-cay"];

			return (
				<>
					{full && (
						<>
							<path className="logo-glow" d="M132-108l150-26v34z" fill={SUN} opacity="0.650" />
							<g fill="none" stroke={CREAM} strokeLinecap="round" strokeWidth="7">
								<path d="M-38 24Q120 40 250 4T452-14q18-6 14-18t-16-6" />
								<path d="M-6 36Q90 44 180 26" />
								<path d="M396-112q34-8 44-22t-8-18-14 12" />
							</g>
						</>
					)}
					<Letters
						depth={{ x: 4, y: 7, colour: INK }}
						edges={[
							[INK, 18],
							[CREAM, 9],
						]}
						fill={RED}
						letters={letters.filter((_, i) => i !== 2)}
					/>
					{/* The lighthouse is the "i". */}
					<g strokeLinejoin="round" transform="translate(126 -14) rotate(6)">
						<path
							d="M-14 0L-9-76H-13V-84H-9V-98L0-112 9-98V-84H13V-76H9L14 0z"
							fill={INK}
							stroke={INK}
							strokeWidth="17"
						/>
						<path d="M-14 0L-9-76H9L14 0z" fill={CREAM} />
						<path d="M-9.500-68H9.500L11-50H-11zM-12-34H12L13-17H-13z" fill={RED} />
						<path d="M-13-84H13V-76H-13z" fill={CREAM} />
						<path d="M-8-98H8V-84H-8z" fill={SUN} />
						<path d="M-12-97L0-113 12-97z" fill={RED} />
					</g>
				</>
			);
		},
	},
	cocorane: {
		box: "-14 -92 532 120",
		full: "-18 -128 566 162",
		draw: ({ full }) => (
			<>
				<Letters
					depth={{ x: 4, y: 8, colour: "#3b2012" }}
					edges={[
						["#3b2012", 20],
						["#8a4b26", 11],
					]}
					fill={(i) => (i === 1 || i === 3 ? "#e2673a" : CREAM)}
					letters={LETTERS.cocorane}
				/>
				{/* The two "o" are cocoa pods, with their ribs. */}
				{[107, 227].map((x) => (
					<g fill="none" key={x} stroke="#ffb27a" strokeLinecap="round" strokeWidth="3">
						<path
							d={`M${x - 20}-44q-6 16 2 32M${x + 20}-44q6 16-2 32M${x - 11}-56q-4 5-5 9M${x + 11}-56q4 5 5 9`}
						/>
						{full && (
							<>
								<path d={`M${x}-66q0-14 8-20`} stroke="#58b368" strokeWidth="6" />
								<path
									d={`M${x + 6}-84q18-22 42-12-14 20-42 12z`}
									fill="#58b368"
									stroke="#3b2012"
									strokeWidth="4"
								/>
							</>
						)}
					</g>
				))}
				{full && (
					<g transform="translate(508 -66)">
						{[0, 72, 144, 216, 288].map((turn) => (
							<path
								d="M0 0q-14-18 0-34 14 16 0 34z"
								fill="#fffdf4"
								key={turn}
								stroke="#3b2012"
								strokeWidth="4"
								transform={`rotate(${turn})`}
							/>
						))}
						<circle fill={SUN} r="8" stroke="#3b2012" strokeWidth="3" />
					</g>
				)}
			</>
		),
	},
	"isla-perdida": {
		box: "276 -178 537 206",
		full: "-70 -150 946 250",
		draw: ({ full }) => (
			<>
				{full && (
					<>
						<ellipse
							className="logo-reef"
							cx="402"
							cy="-32"
							fill="none"
							rx="452"
							ry="98"
							stroke="#86e4d3"
							strokeDasharray="92 24 40 22 130 26"
							strokeLinecap="round"
							strokeWidth="9"
						/>
						<g className="logo-glow" fill="#ffe9a8">
							<Star size={1.5} x={250} y={-116} />
							<Star size={0.8} x={300} y={-104} />
							<Star size={1} x={560} y={-114} />
							<Star size={0.7} x={516} y={-100} />
						</g>
						<g stroke={NAVY} strokeWidth="3" transform="translate(402 50) rotate(-12)">
							<g fill="#86e4d3">
								<path d="M10-12Q24-30 36-26 32-10 18-6zM10 12Q24 30 36 26 32 10 18 6zM-16-10q-12-10-20-6 2 10 14 14zM-16 10q-12 10-20 6 2-10 14-14z" />
								<ellipse cx="32" cy="0" rx="10" ry="7" />
							</g>
							<ellipse fill="#2e8b57" rx="25" ry="18" />
							<path
								d="M-10-14L-4 0-10 14M10-14L4 0 10 14M-4 0H4M-24 0H-4M4 0H24"
								fill="none"
								stroke="#86e4d3"
							/>
						</g>
					</>
				)}
				<Letters
					edges={[
						["#86e4d3", 25],
						[NAVY, 19],
						["#b9f3e6", 3],
					]}
					fill="#b9f3e6"
					letters={full ? LETTERS["isla-perdida"] : PERDIDA}
				/>
				{!full && (
					<g transform="translate(422 -88)">
						<Letters
							edges={[
								["#86e4d3", 25],
								[NAVY, 19],
								["#b9f3e6", 3],
							]}
							fill="#b9f3e6"
							letters={ISLA}
						/>
					</g>
				)}
			</>
		),
	},
} satisfies Record<string, { box: string; full: string; draw: Draw }>;

type IslandLogoProps = {
	island: keyof typeof DRAWINGS;
	/** With its details, for when the Island is chosen. Without them, it is made for the map. */
	full?: boolean;
};

/** The name of an Island in lettering of its own. Decorative: whoever shows it writes the name as text. */
export function IslandLogo({ island, full = false }: IslandLogoProps) {
	const id = useId();
	const { box, full: fullBox, draw } = DRAWINGS[island];

	return (
		<svg
			aria-hidden
			className="block h-auto w-full overflow-visible"
			viewBox={full ? fullBox : box}
		>
			{draw({ full, id })}
		</svg>
	);
}
