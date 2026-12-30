import { Ground, Hill, House, Palm, Rock, Rowboat } from "./drawing";

/** Rocks around the shore, in and out of the water, but not where the boats land. */
const ROCKS = Array.from({ length: 26 }, (_, i) => ({ angle: (i / 26) * Math.PI * 2, i }))
	.filter(({ angle }) => angle < 0.2 || angle > 2)
	.map(({ angle, i }) => ({
		x: Math.round(296 + Math.cos(angle) * (150 + (i % 3) * 6)),
		y: Math.round(318 + Math.sin(angle) * (51 + (i % 3) * 3)),
		size: 7 + ((i * 5) % 4) * 2,
	}))
	.sort((a, b) => a.y - b.y);

const isBehind = ({ y }: { y: number }) => y < 318;

/** White with red stripes, on its rock. */
function Lighthouse() {
	return (
		<g transform="translate(-3 -10)">
			<path className="fill-wall" d="M300 312l8-180h36l8 180q-26 12-52 0z" />
			<path className="fill-coral" d="M306.6 164h38.8l1.6 36h-42zM303.4 236h45.2l1.6 36h-48.4z" />
			<path className="fill-depth opacity-20" d="M328 132h16l8 180q-10 6-22 6z" />
			<path className="fill-window" d="M313 108h26v24h-26z" />
			<path className="fill-sun" d="M320 112h12v18h-12z" />
			<path className="fill-coral" d="M306 109l20-25 20 25zM302 131h48v7h-48z" />
			<path className="fill-none stroke-coral" d="M326 86v-12" strokeWidth="3" />
			<path className="fill-window" d="M321 312v-16q5-7 10 0v18z" />
		</g>
	);
}

/** Nets that dry in the wind. */
function Nets() {
	return (
		<g transform="translate(196 338)">
			<path className="fill-mint" d="M0-14l40 8v10l-40-8z" />
			<path className="fill-none stroke-earth" d="M0 2v-20M20 6v-20M40 10v-20" strokeWidth="3" />
		</g>
	);
}

export const brisaCay = (
	<>
		<Ground grass={126} width={148} x={296} y={318} />
		{ROCKS.filter(isBehind).map((rock) => (
			<Rock {...rock} key={`${rock.x},${rock.y}`} />
		))}
		<Hill height={40} width={104} x={306} y={310} />
		<Palm lean={24} scale={0.9} x={236} y={292} />
		<Palm lean={28} scale={1.1} x={374} y={296} />
		<Palm lean={26} scale={0.9} x={404} y={306} />
		<Lighthouse />
		<House height={15} roof="fill-coral" size={16} wall="fill-wall" x={372} y={324} />
		<House height={15} roof="fill-sea" wall="fill-wall" x={206} y={314} />
		<House height={15} roof="fill-coral" wall="fill-wall" x={246} y={318} />
		<House height={15} roof="fill-sea" wall="fill-wall" x={272} y={338} />
		<Nets />
		{ROCKS.filter((rock) => !isBehind(rock)).map((rock) => (
			<Rock {...rock} key={`${rock.x},${rock.y}`} />
		))}
		<Rowboat paint="fill-coral" x={318} y={360} />
		<Rowboat paint="fill-sea" x={356} y={354} />
		<Rowboat paint="fill-sun" x={392} y={343} />
		<Rowboat paint="fill-coral" x={478} y={352} />
		<Rowboat paint="fill-sun" x={128} y={368} />
	</>
);
