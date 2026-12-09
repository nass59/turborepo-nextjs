import { demoPath, getLiveExperiment } from "@/lib/experiments";

/**
 * Starts a Run: requests the Experiment's Demo page on this same site and streams each Trace
 * event to the client as one line of JSON as soon as it happens.
 */
export async function GET(request: Request, ctx: RouteContext<"/api/run/[experiment]">) {
	const { experiment: slug } = await ctx.params;
	const entry = getLiveExperiment(slug);

	if (!entry) {
		return new Response("Not a Live Experiment", { status: 404 });
	}

	const url = new URL(demoPath(slug), request.url);
	// Forwarded so the Demo request passes the same deployment protection as the visitor's.
	const cookie = request.headers.get("cookie");
	const events = entry.live.run(url, cookie ? { cookie } : {});
	const encoder = new TextEncoder();
	const body = new ReadableStream<Uint8Array>({
		async start(controller) {
			try {
				for await (const event of events) {
					controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
				}

				controller.close();
			} catch (error) {
				controller.error(error);
			}
		},
	});

	return new Response(body, {
		headers: { "content-type": "application/x-ndjson", "cache-control": "no-store" },
	});
}
