import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const createPrismaClient = () =>
	new PrismaClient({
		adapter: new PrismaPg({
			connectionString: process.env.DATABASE_URL,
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
