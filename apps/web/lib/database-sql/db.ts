import { PrismaPg } from "@prisma/adapter-pg";
import { env } from "@/env.mjs";
import { PrismaClient } from "@/generated/prisma/client";

const createPrismaClient = () =>
	new PrismaClient({
		adapter: new PrismaPg({
			// Validated by env.mjs, so pg never falls back to PGHOST/PGDATABASE.
			connectionString: env.DATABASE_URL,
			// pg defaults to no connect timeout; keep the 5s bound Prisma 6 had.
			connectionTimeoutMillis: 5_000,
		}),
	});

const globalForPrisma = global as unknown as {
	prisma: PrismaClient;
};

export const prisma = globalForPrisma.prisma || createPrismaClient();

if (process.env.NODE_ENV !== "production") {
	globalForPrisma.prisma = prisma;
}
