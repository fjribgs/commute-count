import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { routes, vehicles } from "@/server/db/schema";

const vehicleInputSchema = z.object({
  name: z.string().min(1, "Nama kendaraan wajib diisi").max(100),
  subtitle: z.string().max(100).optional(),
  vehicleType: z.enum(["MOTORCYCLE", "CAR"]).default("MOTORCYCLE"),
  efficiencyKmPerLiter: z.coerce
    .number()
    .positive("Efisiensi harus lebih dari 0"),
  fuelType: z.string().min(1, "Jenis BBM wajib diisi").max(50),
  fuelPricePerLiter: z.coerce
    .number()
    .int()
    .positive("Harga BBM harus lebih dari 0"),
  idleFuelRateLiterPerMin: z.coerce.number().min(0).default(0.015),
  isActive: z.boolean().default(false),
});

const routeInputSchema = z.object({
  name: z.string().min(1, "Nama rute wajib diisi").max(150),
  roundTripDistanceKm: z.coerce
    .number()
    .positive("Jarak pulang-pergi harus lebih dari 0"),
  avgTrafficMinutes: z.coerce
    .number()
    .min(0, "Rata-rata macet tidak boleh negatif"),
  stdDevTrafficMinutes: z.coerce
    .number()
    .min(0, "Simpangan baku tidak boleh negatif"),
  isActive: z.boolean().default(false),
});

export const commuteRouter = createTRPCRouter({
  // --- VEHICLES ---
  getVehicles: protectedProcedure.query(async ({ ctx }) => {
    return ctx.db.query.vehicles.findMany({
      where: eq(vehicles.userId, ctx.session.user.id),
      orderBy: [desc(vehicles.isActive), desc(vehicles.createdAt)],
    });
  }),

  createVehicle: protectedProcedure
    .input(vehicleInputSchema)
    .mutation(async ({ ctx, input }) => {
      const existingVehicles = await ctx.db.query.vehicles.findMany({
        where: eq(vehicles.userId, ctx.session.user.id),
      });

      const shouldBeActive =
        existingVehicles.length === 0 ? true : input.isActive;

      if (shouldBeActive) {
        await ctx.db
          .update(vehicles)
          .set({ isActive: false })
          .where(eq(vehicles.userId, ctx.session.user.id));
      }

      const [created] = await ctx.db
        .insert(vehicles)
        .values({
          ...input,
          subtitle: input.subtitle ?? null,
          isActive: shouldBeActive,
          userId: ctx.session.user.id,
        })
        .returning();

      return created;
    }),

  updateVehicle: protectedProcedure
    .input(vehicleInputSchema.extend({ id: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      const { id, ...data } = input;

      if (data.isActive) {
        await ctx.db
          .update(vehicles)
          .set({ isActive: false })
          .where(eq(vehicles.userId, ctx.session.user.id));
      }

      const [updated] = await ctx.db
        .update(vehicles)
        .set({
          ...data,
          subtitle: data.subtitle ?? null,
        })
        .where(
          and(eq(vehicles.id, id), eq(vehicles.userId, ctx.session.user.id)),
        )
        .returning();

      return updated;
    }),

  setActiveVehicle: protectedProcedure
    .input(z.object({ id: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db
        .update(vehicles)
        .set({ isActive: false })
        .where(eq(vehicles.userId, ctx.session.user.id));

      const [activated] = await ctx.db
        .update(vehicles)
        .set({ isActive: true })
        .where(
          and(
            eq(vehicles.id, input.id),
            eq(vehicles.userId, ctx.session.user.id),
          ),
        )
        .returning();

      return activated;
    }),

  deleteVehicle: protectedProcedure
    .input(z.object({ id: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      const [deleted] = await ctx.db
        .delete(vehicles)
        .where(
          and(
            eq(vehicles.id, input.id),
            eq(vehicles.userId, ctx.session.user.id),
          ),
        )
        .returning();

      if (deleted?.isActive) {
        const remaining = await ctx.db.query.vehicles.findFirst({
          where: eq(vehicles.userId, ctx.session.user.id),
          orderBy: [desc(vehicles.createdAt)],
        });

        if (remaining) {
          await ctx.db
            .update(vehicles)
            .set({ isActive: true })
            .where(eq(vehicles.id, remaining.id));
        }
      }

      return deleted;
    }),

  // --- ROUTES ---
  getRoutes: protectedProcedure.query(async ({ ctx }) => {
    return ctx.db.query.routes.findMany({
      where: eq(routes.userId, ctx.session.user.id),
      orderBy: [desc(routes.isActive), desc(routes.createdAt)],
    });
  }),

  createRoute: protectedProcedure
    .input(routeInputSchema)
    .mutation(async ({ ctx, input }) => {
      const existingRoutes = await ctx.db.query.routes.findMany({
        where: eq(routes.userId, ctx.session.user.id),
      });

      const shouldBeActive =
        existingRoutes.length === 0 ? true : input.isActive;

      if (shouldBeActive) {
        await ctx.db
          .update(routes)
          .set({ isActive: false })
          .where(eq(routes.userId, ctx.session.user.id));
      }

      const [created] = await ctx.db
        .insert(routes)
        .values({
          ...input,
          isActive: shouldBeActive,
          userId: ctx.session.user.id,
        })
        .returning();

      return created;
    }),

  updateRoute: protectedProcedure
    .input(routeInputSchema.extend({ id: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      const { id, ...data } = input;

      if (data.isActive) {
        await ctx.db
          .update(routes)
          .set({ isActive: false })
          .where(eq(routes.userId, ctx.session.user.id));
      }

      const [updated] = await ctx.db
        .update(routes)
        .set(data)
        .where(and(eq(routes.id, id), eq(routes.userId, ctx.session.user.id)))
        .returning();

      return updated;
    }),

  setActiveRoute: protectedProcedure
    .input(z.object({ id: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db
        .update(routes)
        .set({ isActive: false })
        .where(eq(routes.userId, ctx.session.user.id));

      const [activated] = await ctx.db
        .update(routes)
        .set({ isActive: true })
        .where(
          and(eq(routes.id, input.id), eq(routes.userId, ctx.session.user.id)),
        )
        .returning();

      return activated;
    }),

  deleteRoute: protectedProcedure
    .input(z.object({ id: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      const [deleted] = await ctx.db
        .delete(routes)
        .where(
          and(eq(routes.id, input.id), eq(routes.userId, ctx.session.user.id)),
        )
        .returning();

      if (deleted?.isActive) {
        const remaining = await ctx.db.query.routes.findFirst({
          where: eq(routes.userId, ctx.session.user.id),
          orderBy: [desc(routes.createdAt)],
        });

        if (remaining) {
          await ctx.db
            .update(routes)
            .set({ isActive: true })
            .where(eq(routes.id, remaining.id));
        }
      }

      return deleted;
    }),

    getActiveContext: protectedProcedure.query(async ({ ctx }) => {
    const [activeVehicle, activeRoute] = await Promise.all([
      ctx.db.query.vehicles.findFirst({
        where: and(
          eq(vehicles.userId, ctx.session.user.id),
          eq(vehicles.isActive, true),
        ),
      }),
      ctx.db.query.routes.findFirst({
        where: and(
          eq(routes.userId, ctx.session.user.id),
          eq(routes.isActive, true),
        ),
      }),
    ]);

    return {
      activeVehicle: activeVehicle ?? null,
      activeRoute: activeRoute ?? null,
    };
  }),
});
