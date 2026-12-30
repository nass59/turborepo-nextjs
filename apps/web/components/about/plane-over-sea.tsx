import { Ground, House, Palm, Plane, Sailboat, Tree } from "@/components/island-model/drawing";

/** Our plane, low over two small islands. Decorative. */
export function PlaneOverSea() {
	return (
		<svg aria-hidden className="block w-full" viewBox="0 0 600 480">
			<circle className="fill-disc" cx="300" cy="230" r="222" />
			<g className="fill-foam opacity-60">
				<path d="M60 130q4-24 28-20 14-24 38-6 26-2 24 26z" />
				<path d="M452 78q4-20 24-16 12-20 32-6 22-2 20 22z" />
			</g>
			<Ground grass={62} width={92} x={160} y={400} />
			<Palm lean={6} scale={0.9} x={112} y={396} />
			<Tree size={16} x={196} y={396} />
			<House height={18} roof="fill-coral" wall="fill-wall" x={158} y={410} />
			<Ground grass={34} width={56} x={440} y={372} />
			<Palm lean={-8} scale={0.7} x={446} y={370} />
			<Sailboat x={318} y={430} />
			<Plane scale={2.5} x={300} y={225} />
		</svg>
	);
}
