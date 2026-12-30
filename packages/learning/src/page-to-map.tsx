/** An empty page, and the plane that leaves it for one with a sea and an island. Decorative. */
export function PageToMap() {
	return (
		<svg aria-hidden className="block w-full" viewBox="0 0 600 300">
			<g className="stroke-on-field" strokeWidth="5">
				<rect className="fill-wall" height="150" rx="16" width="200" x="20" y="120" />
				<rect className="fill-sea" height="200" rx="16" width="250" x="330" y="70" />
			</g>
			<g className="fill-dusk">
				<rect height="14" rx="7" width="110" x="44" y="150" />
				<rect height="8" rx="4" width="150" x="44" y="180" />
			</g>
			<ellipse className="fill-disc" cx="455" cy="196" rx="92" ry="42" />
			<ellipse className="fill-sand" cx="455" cy="192" rx="70" ry="28" />
			<path className="fill-land" d="M400 190q26-20 34-54 20-22 42 0 10 36 34 54-54 18-110 0z" />
			<path className="fill-coral" d="M434 136q20-22 42 0-20 12-42 0z" />
			<path
				className="fill-none stroke-on-field"
				d="M120 104Q210 10 330 44"
				strokeDasharray="2 14"
				strokeLinecap="round"
				strokeWidth="5"
			/>
			<path className="fill-coral" d="m380 58-46-32 10 22-18 14 22 2z" />
		</svg>
	);
}
