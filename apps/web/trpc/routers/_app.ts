import { creditsRouter } from "@/modules/credits/server/procedures";
import { messagesRouter } from "@/modules/messages/server/procedures";
import { projectsRouter } from "@/modules/projects/server/procedures";
import { createTRPCRouter } from "../init";

export const appRouter = createTRPCRouter({
	credits: creditsRouter,
	messages: messagesRouter,
	projects: projectsRouter,
});

// export type definition of API
export type AppRouter = typeof appRouter;
