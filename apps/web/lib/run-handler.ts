import { LiveUnavailable } from "@workspace/trace";
import { demoPath, getLiveExperiment } from "@/lib/experiments";
import { type CountRun, quotaKey, RUNS_PER_DAY } from "@/lib/run-quota";

/**
 * The line the Run endpoint sends in place of Trace events when the Demo won't run live:
 * the visitor's quota is reached, or the Demo itself can't run (an AI budget used up).
 */
export type ReplaySignal = { replay: "quota" | "unavailable" };

export type RunHandlerDeps = {
	countRun: CountRun;
	/** True when BotID says the request comes from a bot. */
	isBot: () => Promise<boolean>;
	now?: () => Date;
};

const encoder = new TextEncoder();
const line = (value: unknown) => encoder.encode(`${JSON.stringify(value)}\n`);

const ndjson = (body: ReadableStream<Uint8Array>) =>
	new Response(body, {
		headers: { "content-type": "application/x-ndjson", "cache-control": "no-store" },
	});

const replay = (reason: ReplaySignal["replay"]) =>
	ndjson(
		new ReadableStream({
			start(controller) {
				controller.enqueue(line({ replay: reason } satisfies ReplaySignal));
				controller.close();
			},
		}),
	);

/**
 * The Run endpoint: rejects bots, counts the visitor's Runs, then requests the Experiment's Demo
 * and streams each Trace event as one line of JSON as soon as it happens. Past the quota, or when
 * the Demo can't run live, it sends a Replay signal instead, without running the Demo.
 */
export function createRunHandler({ countRun, isBot, now = () => new Date() }: RunHandlerDeps) {
	return async function GET(request: Request, ctx: RouteContext<"/api/run/[experiment]">) {
		const { experiment: slug } = await ctx.params;
		const entry = getLiveExperiment(slug);

		if (!entry) {
			return new Response("Not a Live Experiment", { status: 404 });
		}

		// Checked before counting, so bots can't use up a visitor's quota.
		if (await isBot()) {
			return new Response("Bots can't start a Run", { status: 403 });
		}

		if ((await countRun(quotaKey(slug, request, now()))) > RUNS_PER_DAY) {
			return replay("quota");
		}

		const url = new URL(demoPath(slug), request.url);
		// Forwarded so the Demo request passes the same deployment protection as the visitor's.
		const cookie = request.headers.get("cookie");
		const events = entry.live.run(url, cookie ? { cookie } : {});

		return ndjson(
			new ReadableStream({
				async start(controller) {
					try {
						for await (const event of events) {
							controller.enqueue(line(event));
						}
					} catch (error) {
						if (!(error instanceof LiveUnavailable)) {
							controller.error(error);

							return;
						}

						console.warn(`Run of ${slug} unavailable, sending a Replay: ${error.message}`);
						controller.enqueue(line({ replay: "unavailable" } satisfies ReplaySignal));
					}

					controller.close();
				},
			}),
		);
	};
}
