import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// Prisma 7 no longer loads env files itself. Mirror Next.js: .env.local wins over .env.
config({ path: [".env.local", ".env"], quiet: true });

export default defineConfig({
	schema: "prisma/schema.prisma",
	migrations: {
		path: "prisma/migrations",
	},
	datasource: {
		// Left optional so `prisma generate` (postinstall) works without a database.
		url: process.env.DATABASE_URL,
	},
});
