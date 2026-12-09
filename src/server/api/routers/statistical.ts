import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { buildStatisticalDashboard } from "@/app/_components/statistical/transform-scenario";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { commuteScenarios, dailyLogs } from "@/server/db/schema";

export const statisticalRouter = createTRPCRouter({
  getDeepAnalysis: protectedProcedure
    .input(
      z
        .object({
          scenarioId: z.string().optional(),
        })
        .optional(),
    )
    .query(async ({ ctx, input }) => {
      const userId = ctx.session.user.id;

      const targetScenario = await ctx.db.query.commuteScenarios.findFirst({
        where: input?.scenarioId
          ? and(
              eq(commuteScenarios.id, input.scenarioId),
              eq(commuteScenarios.userId, userId),
            )
          : and(
              eq(commuteScenarios.userId, userId),
              eq(commuteScenarios.isCurrentActive, true),
            ),
        with: {
          vehicle: {
            columns: {
              efficiencyKmPerLiter: true,
              idleFuelRateLiterPerMin: true,
              fuelPricePerLiter: true,
            },
          },
        },
        orderBy: [desc(commuteScenarios.updatedAt)],
      });

      if (!targetScenario) {
        return null;
      }

      const userLogs = await ctx.db.query.dailyLogs.findMany({
        where: eq(dailyLogs.userId, userId),
        columns: {
          actualDistanceKm: true,
          actualTrafficMinutes: true,
          estimatedFuelUsedLiters: true,
        },
        orderBy: [desc(dailyLogs.commuteDate)],
        limit: 90,
      });

      return buildStatisticalDashboard(targetScenario, userLogs);
    }),
});
