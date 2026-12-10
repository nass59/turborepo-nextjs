import { initBotId } from "botid/client/core";

// BotID challenges the browser before each Run request, so the Run endpoint can tell bots apart.
// It only runs on Vercel, where the challenge is served; the server skips its check elsewhere too.
if (process.env.NEXT_PUBLIC_VERCEL_ENV) {
	initBotId({ protect: [{ path: "/api/run/*", method: "GET" }] });
}
