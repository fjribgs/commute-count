import { and, desc, eq, gte, lt } from "drizzle-orm";
import * as ss from "simple-statistics";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import {
  commuteScenarios,
  dailyLogs,
  routes,
  vehicles,
} from "@/server/db/schema";

const createLogInputSchema = z.object({
  commuteDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD"),
  routeId: z.string().min(1, "Rute wajib dipilih"),
  vehicleId: z.string().min(1, "Kendaraan wajib dipilih"),
  actualDistanceKm: z.coerce
    .number()
    .positive("Jarak tempuh harus lebih dari 0"),
  actualTrafficMinutes: z.coerce
    .number()
    .min(0, "Waktu macet tidak boleh negatif"),
  estimatedFuelUsedLiters: z.coerce
    .number()
    .positive("Pemakaian BBM harus lebih dari 0"),
  actualCostRp: z.coerce.number().positive("Biaya aktual harus lebih dari 0"),
  notes: z.string().max(255).optional(),
});

function parseMonthRange(monthKey: string): { start: Date; end: Date } {
  const [yearStr, monthStr] = monthKey.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);

  if (
    Number.isNaN(year) ||
    Number.isNaN(month) ||
    month < 1 ||
    month > 12
  ) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Format bulan tidak valid (YYYY-MM).",
    });
  }

  const start = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0));
  const end = new Date(Date.UTC(year, month, 1, 0, 0, 0));
  return { start, end };
}

function resolveStatusBadge(
  actualTrafficMinutes: number,
  avgTrafficMinutes: number,
  stdDevTrafficMinutes: number,
): "ON_TRACK" | "TRAFFIC_SPIKE" | "BELOW_FORECAST" {
  const spikeThreshold =
    stdDevTrafficMinutes > 0
      ? avgTrafficMinutes + stdDevTrafficMinutes
      : avgTrafficMinutes + 15;

  if (actualTrafficMinutes > spikeThreshold) {
    return "TRAFFIC_SPIKE";
  }

  if (
    stdDevTrafficMinutes > 0 &&
    actualTrafficMinutes < Math.max(0, avgTrafficMinutes - 0.75 * stdDevTrafficMinutes)
  ) {
    return "BELOW_FORECAST";
  }

  return "ON_TRACK";
}

export const logsRouter = createTRPCRouter({
  getDashboardData: protectedProcedure.query(async ({ ctx }) => {
    const userId = ctx.session.user.id;

    const [userRoutes, userVehicles, activeScenario, userLogs] =
      await Promise.all([
        ctx.db.query.routes.findMany({
          where: eq(routes.userId, userId),
          orderBy: [desc(routes.isActive), desc(routes.createdAt)],
        }),
        ctx.db.query.vehicles.findMany({
          where: eq(vehicles.userId, userId),
          orderBy: [desc(vehicles.isActive), desc(vehicles.createdAt)],
        }),
        ctx.db.query.commuteScenarios.findFirst({
          where: and(
            eq(commuteScenarios.userId, userId),
            eq(commuteScenarios.isCurrentActive, true),
          ),
          orderBy: [desc(commuteScenarios.createdAt)],
        }),
        ctx.db.query.dailyLogs.findMany({
          where: eq(dailyLogs.userId, userId),
          with: {
            route: true,
            vehicle: true,
          },
          orderBy: [desc(dailyLogs.commuteDate), desc(dailyLogs.createdAt)],
        }),
      ]);

    return {
      routes: userRoutes,
      vehicles: userVehicles,
      activeScenario: activeScenario ?? null,
      logs: userLogs,
    };
  }),

  createLog: protectedProcedure
    .input(createLogInputSchema)
    .mutation(async ({ ctx, input }) => {
      const userId = ctx.session.user.id;

      const [route, vehicle, activeScenario] = await Promise.all([
        ctx.db.query.routes.findFirst({
          where: and(eq(routes.id, input.routeId), eq(routes.userId, userId)),
        }),
        ctx.db.query.vehicles.findFirst({
          where: and(
            eq(vehicles.id, input.vehicleId),
            eq(vehicles.userId, userId),
          ),
        }),
        ctx.db.query.commuteScenarios.findFirst({
          where: and(
            eq(commuteScenarios.userId, userId),
            eq(commuteScenarios.isCurrentActive, true),
          ),
          orderBy: [desc(commuteScenarios.createdAt)],
        }),
      ]);

      if (!route) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Rute yang dipilih tidak ditemukan.",
        });
      }

      if (!vehicle) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Kendaraan yang dipilih tidak ditemukan.",
        });
      }

      const [yearStr, monthStr, dayStr] = input.commuteDate.split("-");
      const commuteDate = new Date(
        Date.UTC(Number(yearStr), Number(monthStr) - 1, Number(dayStr), 12, 0, 0),
      );

      const statusBadge = resolveStatusBadge(
        input.actualTrafficMinutes,
        route.avgTrafficMinutes,
        route.stdDevTrafficMinutes,
      );

      const [created] = await ctx.db
        .insert(dailyLogs)
        .values({
          userId,
          scenarioId: activeScenario?.id ?? null,
          routeId: route.id,
          vehicleId: vehicle.id,
          commuteDate,
          actualDistanceKm: input.actualDistanceKm,
          actualTrafficMinutes: input.actualTrafficMinutes,
          estimatedFuelUsedLiters: Number(
            input.estimatedFuelUsedLiters.toFixed(2),
          ),
          actualCostRp: Math.round(input.actualCostRp),
          statusBadge,
          notes: input.notes?.trim() ? input.notes.trim() : null,
        })
        .returning();

      return created;
    }),

  deleteLog: protectedProcedure
    .input(z.object({ id: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      const [deleted] = await ctx.db
        .delete(dailyLogs)
        .where(
          and(
            eq(dailyLogs.id, input.id),
            eq(dailyLogs.userId, ctx.session.user.id),
          ),
        )
        .returning();

      if (!deleted) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Catatan perjalanan tidak ditemukan.",
        });
      }

      return deleted;
    }),

  recalibrateModel: protectedProcedure
    .input(
      z.object({
        month: z.string().regex(/^\d{4}-\d{2}$/),
        routeId: z.string().min(1),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const userId = ctx.session.user.id;
      const { start, end } = parseMonthRange(input.month);

      const targetRoute = await ctx.db.query.routes.findFirst({
        where: and(eq(routes.id, input.routeId), eq(routes.userId, userId)),
      });

      if (!targetRoute) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Rute target kalibrasi tidak ditemukan.",
        });
      }

      const monthRouteLogs = await ctx.db.query.dailyLogs.findMany({
        where: and(
          eq(dailyLogs.userId, userId),
          eq(dailyLogs.routeId, targetRoute.id),
          gte(dailyLogs.commuteDate, start),
          lt(dailyLogs.commuteDate, end),
        ),
      });

      const logsToUse =
        monthRouteLogs.length >= 2
          ? monthRouteLogs
          : await ctx.db.query.dailyLogs.findMany({
              where: and(
                eq(dailyLogs.userId, userId),
                gte(dailyLogs.commuteDate, start),
                lt(dailyLogs.commuteDate, end),
              ),
            });

      if (logsToUse.length < 2) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message:
            "Minimal 2 catatan perjalanan di bulan ini diperlukan untuk kalibrasi ulang.",
        });
      }

      const delays = logsToUse.map((log) => log.actualTrafficMinutes);
      const empiricalMean = Number(ss.mean(delays).toFixed(1));
      const empiricalStdDev = Number(
        ss.sampleStandardDeviation(delays).toFixed(1),
      );

      // Empirical Bayes blend: gabungkan prior rute dengan observasi aktual
      // Bobot observasi tumbuh seiring jumlah hari tercatat (n / (n + 5))
      const weight = logsToUse.length / (logsToUse.length + 5);
      const calibratedMean = Number(
        (
          (1 - weight) * targetRoute.avgTrafficMinutes +
          weight * empiricalMean
        ).toFixed(1),
      );
      const calibratedStdDev = Number(
        (
          (1 - weight) * targetRoute.stdDevTrafficMinutes +
          weight * empiricalStdDev
        ).toFixed(1),
      );

      const [updatedRoute] = await ctx.db
        .update(routes)
        .set({
          avgTrafficMinutes: calibratedMean,
          stdDevTrafficMinutes: calibratedStdDev,
        })
        .where(and(eq(routes.id, targetRoute.id), eq(routes.userId, userId)))
        .returning();

      await ctx.db
        .update(commuteScenarios)
        .set({
          avgTrafficMinutes: calibratedMean,
          stdDevTrafficMinutes: calibratedStdDev,
        })
        .where(
          and(
            eq(commuteScenarios.userId, userId),
            eq(commuteScenarios.routeId, targetRoute.id),
            eq(commuteScenarios.isCurrentActive, true),
          ),
        );

      return {
        updatedRoute,
        sampleCount: logsToUse.length,
        empiricalMean,
        empiricalStdDev,
        calibratedMean,
        calibratedStdDev,
      };
    }),
});
