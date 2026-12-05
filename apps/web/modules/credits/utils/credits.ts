import { auth } from "@clerk/nextjs/server";
import { RateLimiterPrisma } from "rate-limiter-flexible";
import { prisma } from "@/lib/database-sql/db";

const FREE_CREDITS = 2;
const PRO_CREDITS = 5;
const NB_DAYS = 30;
const DURATION = 60 * 60 * 24 * NB_DAYS; // 30 days in seconds
const GENERATION_COST = 1; // each Generation costs 1 Credit

export const getCreditTracker = async () => {
	const { has } = await auth();
	const hasProAccess = has({ plan: "pro" });

	// rate-limiter-flexible calls its allowance `points`; here one point is one Credit.
	const creditTracker = new RateLimiterPrisma({
		storeClient: prisma,
		tableName: "Credit",
		points: hasProAccess ? PRO_CREDITS : FREE_CREDITS,
		duration: DURATION,
	});

	return creditTracker;
};

export const consumeCredits = async () => {
	const { userId } = await auth();

	if (!userId) {
		throw new Error("User not authenticated");
	}

	const creditTracker = await getCreditTracker();
	const result = await creditTracker.consume(userId, GENERATION_COST);

	return result;
};

export const getCreditStatus = async () => {
	const { userId } = await auth();

	if (!userId) {
		throw new Error("User not authenticated");
	}

	const creditTracker = await getCreditTracker();
	const result = await creditTracker.get(userId);

	if (!result) {
		return null;
	}

	return {
		remainingCredits: result.remainingPoints,
		msBeforeNext: result.msBeforeNext,
	};
};
