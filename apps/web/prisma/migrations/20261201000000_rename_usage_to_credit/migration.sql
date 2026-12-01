-- Rename the rate-limiter table from "Usage" to "Credit" (see CONTEXT.md).
ALTER TABLE "public"."Usage" RENAME TO "Credit";
ALTER TABLE "public"."Credit" RENAME CONSTRAINT "Usage_pkey" TO "Credit_pkey";
