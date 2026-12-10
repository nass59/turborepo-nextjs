import { checkBotId } from "botid/server";
import { createRunHandler } from "@/lib/run-handler";
import { defaultCounter } from "@/lib/run-quota";

/** Starts a Run of a Live Experiment's Demo. See `createRunHandler` for the guards. */
export const GET = createRunHandler({
	countRun: defaultCounter(),
	// BotID only runs on Vercel: anywhere else there is no service to ask, so every request passes.
	isBot: async () =>
		(await checkBotId({ developmentOptions: { isDevelopment: !process.env.VERCEL } })).isBot,
});
