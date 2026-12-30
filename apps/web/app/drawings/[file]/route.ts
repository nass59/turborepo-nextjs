import { DRAWING, drawingFile, paintWithVariables } from "@/components/island-model/file";
import { MODELS } from "@/components/island-model/models";
import { ISLANDS } from "@/lib/islands";

export const generateStaticParams = () => ISLANDS.map(({ slug }) => ({ file: drawingFile(slug) }));

/** The land of an Island as an SVG file. In the page itself, it would be there twice: as HTML and in React's data. */
export async function GET(_: Request, { params }: RouteContext<"/drawings/[file]">) {
	const { file } = await params;
	const island = ISLANDS.find(({ slug }) => drawingFile(slug) === file);

	if (!island) {
		return new Response(null, { status: 404 });
	}

	// Next.js refuses a plain import of it, because a page never needs it.
	const { renderToStaticMarkup } = await import("react-dom/server");
	const land = paintWithVariables(renderToStaticMarkup(MODELS[island.slug]));

	return new Response(
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 480"><g id="${DRAWING}">${land}</g></svg>`,
		{
			headers: {
				"content-type": "image/svg+xml",
				// A drawing one day out of date does no harm.
				"cache-control": "public, max-age=86400, stale-while-revalidate=604800",
			},
		},
	);
}
