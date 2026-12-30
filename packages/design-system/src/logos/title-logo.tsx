import { useId } from "react";
import { LETTERS } from "@workspace/design-system/lib/logo-letters";
import { CREAM, Letters, NAVY, PlaneMark, RED, SUN } from "@workspace/design-system/logos/parts";

/** "Tamarinds", with the archipelago seen through its letters. */
export function TamarindsWord({ id }: { id: string }) {
	return (
		<>
			<linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
				<stop offset="0" stopColor="#d63d2e" />
				<stop offset="0.600" stopColor="#f2683f" />
				<stop offset="1" stopColor="#ffa44d" />
			</linearGradient>
			<clipPath id={`${id}c`}>
				<path d={LETTERS.tamarinds.join("")} />
			</clipPath>
			{/* A dark line, then a wide light one: the letters stay clear whatever is inside them. */}
			<Letters
				depth={{ x: 0, y: 13, colour: "#147a92" }}
				edges={[
					[NAVY, 32],
					[CREAM, 19],
					[NAVY, 5],
				]}
				fill={CREAM}
				letters={LETTERS.tamarinds}
			/>
			{/* The Islands themselves, seen through the letters. Nothing in here is as light as the line around them. */}
			<g clipPath={`url(#${id}c)`}>
				<path d="M-10-140H800V-46H-10z" fill={`url(#${id})`} />
				<circle cx="410" cy="-50" fill={SUN} r="44" />
				<path d="M34-44Q82-58 102-98H128Q146-58 196-44z" fill="#1c6b43" />
				<path d="M102-98H128L123-84 115-91 107-82z" fill={SUN} />
				<path d="M500-44Q566-92 622-62T740-44z" fill="#1c6b43" />
				<path d="M-10-46H800V-18H-10z" fill="#168fa8" />
				<path d="M-10-20Q90-28 190-19T390-20 590-19 800-21V12H-10z" fill="#0f6479" />
				<g fill="none" stroke="#5fd0cf" strokeLinecap="round" strokeWidth="4">
					<path d="M14-34h40M196-36h44M330-32h40M396-36h30M660-34h50M748-32h30" />
					<path d="M70-10h40M230-8h46M420-10h40M540-8h44M690-10h50" />
				</g>
			</g>
		</>
	);
}

/** The top or bottom of the towed banner, which moves like cloth. The letters on it follow the same line. */
const cloth = (from: number, to: number, y: number) =>
	Array.from({ length: 31 }, (_, i) => {
		const x = from + ((to - from) * i) / 30;

		return `${x.toFixed(1)} ${(y + 6 * Math.sin(x / 85)).toFixed(1)}`;
	}).join("L");

/** The sentence before the name, on a banner that our plane tows. */
function Banner() {
	return (
		<>
			<path d="M604-196L664-204M604-178L664-200" fill="none" stroke={NAVY} strokeWidth="4" />
			<path
				d={`M${cloth(-14, 606, -218)}L${cloth(606, -14, -164)}L12-192z`}
				fill={CREAM}
				stroke={NAVY}
				strokeLinejoin="round"
				strokeWidth="7"
			/>
			<path d={`M${cloth(596, 606, -215)}L${cloth(606, 596, -167)}z`} fill={RED} />
			<path d={LETTERS["fly-between"].join("")} fill={NAVY} />
			<PlaneMark size={0.72} turn={-10} x={730} y={-200} />
		</>
	);
}

/** "Fly between the six islands of the Tamarinds. An original Next.js starter", in one drawing. Decorative. */
export function TitleLogo() {
	const id = useId();

	return (
		<svg aria-hidden className="block h-auto w-full overflow-visible" viewBox="-24 -250 840 344">
			<TamarindsWord id={id} />
			<Letters
				depth={{ x: 1, y: 4, colour: NAVY, edge: 13 }}
				edges={[[NAVY, 13]]}
				fill={SUN}
				letters={LETTERS["original-starter"]}
			/>
			<Banner />
		</svg>
	);
}
