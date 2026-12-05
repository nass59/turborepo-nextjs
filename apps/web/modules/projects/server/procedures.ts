import { TRPCError } from "@trpc/server";
import { generateSlug } from "random-word-slugs";
import { z } from "zod";
import { inngest } from "@/inngest/client";
import { prisma } from "@/lib/database-sql/db";
import { consumeCredits } from "@/modules/credits/utils/credits";
import { createTRPCRouter, protectedProcedure } from "@/trpc/init";

const MAX_PROMPT_LENGTH = 10_000;

export const projectsRouter = createTRPCRouter({
	getOne: protectedProcedure
		.input(
			z.object({
				id: z.string().min(1, { error: "Id is required" }),
			}),
		)
		.query(async ({ input, ctx }) => {
			const existingProject = await prisma.project.findUnique({
				where: {
					id: input.id,
					userId: ctx.auth.userId,
				},
			});

			if (!existingProject) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: "Project not found",
				});
			}

			return existingProject;
		}),
	getMany: protectedProcedure.query(async ({ ctx }) => {
		return await prisma.project.findMany({
			where: { userId: ctx.auth.userId },
			orderBy: { updatedAt: "desc" },
		});
	}),
	create: protectedProcedure
		.input(
			z.object({
				prompt: z
					.string()
					.min(1, { error: "Prompt cannot be empty" })
					.max(MAX_PROMPT_LENGTH, { error: "Prompt is too long" }),
			}),
		)
		.mutation(async ({ input, ctx }) => {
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

			const createdProject = await prisma.project.create({
				data: {
					userId: ctx.auth.userId,
					name: generateSlug(2, { format: "kebab" }),
					messages: {
						create: {
							content: input.prompt,
							role: "USER",
							type: "RESULT",
						},
					},
				},
			});

			await inngest.send({
				name: "generation/requested",
				data: {
					prompt: input.prompt,
					projectId: createdProject.id,
				},
			});

			return createdProject;
		}),
});
