import { createHash } from "node:crypto";
import { Redis } from "@upstash/redis";

/** Live Runs one visitor may start per Experiment per day (ADR 0012). The next one gets a Replay. */
export const RUNS_PER_DAY = 10;

const DAY_SECONDS = 24 * 60 * 60;

/** Adds one Run to the count under `key` and returns the new count. */
export type CountRun = (key: string) => Promise<number>;

/**
 * Counts in this process only: for local runs and tests, where nothing is shared between servers.
 * O(1) per Run; one entry per visitor per Experiment per day, never evicted.
 */
export function memoryCounter(): CountRun {
	const counts = new Map<string, number>();

	return async (key) => {
		const count = (counts.get(key) ?? 0) + 1;
		counts.set(key, count);

		return count;
	};
}

/** Counts in Redis, so every server instance shares one quota. Each key expires after a day. */
export function redisCounter(redis: Redis): CountRun {
	return async (key) => {
		const count = await redis.incr(key);

		if (count === 1) {
			await redis.expire(key, DAY_SECONDS);
		}

		return count;
	};
}

/**
 * Counts with `primary`, and with `fallback` whenever `primary` fails, so a store outage never
 * breaks Run live: the quota is then only counted per server instance until the store is back.
 */
export function withFallback(primary: CountRun, fallback: CountRun): CountRun {
	return async (key) => {
		try {
			return await primary(key);
		} catch (error) {
			console.error("Run quota store failed, counting in memory:", error);

			return fallback(key);
		}
	};
}

/** Redis when the store's variables are set (Upstash or the Vercel Marketplace), otherwise memory. */
export function defaultCounter(): CountRun {
	const configured = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;

	if (configured) {
		return withFallback(redisCounter(Redis.fromEnv()), memoryCounter());
	}

	if (process.env.VERCEL) {
		console.warn("No Redis store: the live Run quota is counted per server instance.");
	}

	return memoryCounter();
}

/**
 * The key for one visitor's Runs today (UTC), shared by every Live Experiment: the quota is 10 Runs
 * per visitor, not per Experiment. There are no accounts, so the visitor is their IP address, hashed
 * so the store never holds it.
 */
export function quotaKey(request: Request, now: Date) {
	const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
	const visitor = createHash("sha256").update(ip).digest("hex").slice(0, 16);

	return `run:${now.toISOString().slice(0, 10)}:${visitor}`;
}
