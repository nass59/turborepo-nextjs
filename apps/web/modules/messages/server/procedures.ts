import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { inngest } from "@/inngest/client";
import { prisma } from "@/lib/database-sql/db";
import { consumeCredits } from "@/modules/credits/utils/credits";
import { createTRPCRouter, protectedProcedure } from "@/trpc/init";

const MAX_PROMPT_LENGTH = 10_000;

export const messagesRouter = createTRPCRouter({
	getMany: protectedProcedure
		.input(
			z.object({
				projectId: z.string().min(1, { error: "Project ID is required" }),
			}),
		)
		.query(async ({ input, ctx }) => {
			return await prisma.message.findMany({
				where: {
					projectId: input.projectId,
					project: { userId: ctx.auth.userId },
				},
				include: { fragment: true },
				orderBy: { updatedAt: "asc" },
			});
		}),
	create: protectedProcedure
		.input(
			z.object({
				prompt: z
					.string()
					.min(1, { error: "Prompt cannot be empty" })
					.max(MAX_PROMPT_LENGTH, { error: "Prompt is too long" }),
				projectId: z.string().min(1, { error: "Project ID is required" }),
			}),
		)
		.mutation(async ({ input, ctx }) => {
			const existingProject = await prisma.project.findUnique({
				where: {
					id: input.projectId,
					userId: ctx.auth.userId,
				},
			});

			if (!existingProject) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: "Project not found",
				});
			}

			try {
				await consumeCredits();
			} catch (error) {
				if (error instanceof Error) {
					console.error("consumeCredits failed:", error);
					throw new TRPCError({
						code: "BAD_REQUEST",
						message: "Something went wrong",
					});
				}

				throw new TRPCError({
					code: "TOO_MANY_REQUESTS",
					message: "You have run out of credits.",
				});
			}

			const createdMessage = await prisma.message.create({
				data: {
					projectId: existingProject.id,
					content: input.prompt,
					role: "USER",
					type: "RESULT",
				},
			});

			await inngest.send({
				name: "generation/requested",
				data: {
					prompt: input.prompt,
					projectId: existingProject.id,
				},
			});

			return createdMessage;
		}),
});
