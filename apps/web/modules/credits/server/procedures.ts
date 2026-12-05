import { createTRPCRouter, protectedProcedure } from "@/trpc/init";
import { getCreditStatus } from "../utils/credits";

export const creditsRouter = createTRPCRouter({
	status: protectedProcedure.query(async () => {
		try {
			const result = await getCreditStatus();
			return result;
		} catch {
			return null;
		}
	}),
});
