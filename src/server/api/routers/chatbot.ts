import { GoogleGenAI } from "@google/genai";
import { and, asc, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { buildStatisticalDashboard } from "@/app/_components/statistical/transform-scenario";
import { env } from "@/env";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import {
  chatMessages,
  commuteScenarios,
  dailyLogs,
  routes,
  vehicles,
} from "@/server/db/schema";

const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });

export const chatbotRouter = createTRPCRouter({
  getHistory: protectedProcedure.query(async ({ ctx }) => {
    return ctx.db.query.chatMessages.findMany({
      where: eq(chatMessages.userId, ctx.session.user.id),
      orderBy: [asc(chatMessages.createdAt)],
      limit: 50,
    });
  }),

  clearHistory: protectedProcedure.mutation(async ({ ctx }) => {
    await ctx.db
      .delete(chatMessages)
      .where(eq(chatMessages.userId, ctx.session.user.id));
    return { success: true };
  }),

  sendMessage: protectedProcedure
    .input(
      z.object({
        message: z.string().min(1).max(2000),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const userId = ctx.session.user.id;

      await ctx.db.insert(chatMessages).values({
        userId,
        role: "user",
        content: input.message,
      });

      const [userVehicles, userRoutes, activeScenario, recentLogs, pastChats] =
        await Promise.all([
          ctx.db.query.vehicles.findMany({
            where: eq(vehicles.userId, userId),
          }),
          ctx.db.query.routes.findMany({
            where: eq(routes.userId, userId),
          }),
          ctx.db.query.commuteScenarios.findFirst({
            where: and(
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
          }),
          ctx.db.query.dailyLogs.findMany({
            where: eq(dailyLogs.userId, userId),
            orderBy: [desc(dailyLogs.commuteDate)],
            limit: 15,
          }),
          ctx.db.query.chatMessages.findMany({
            where: eq(chatMessages.userId, userId),
            orderBy: [desc(chatMessages.createdAt)],
            limit: 12,
          }),
        ]);

      const deepStats = activeScenario
        ? buildStatisticalDashboard(activeScenario, recentLogs)
        : null;

      const systemInstruction = `
Kamu adalah **CommuteCount AI**, asisten analis keuangan & statistik transportasi pribadi milik ${ctx.session.user.name ?? "Pengguna"}.
Tugas utamamu adalah menjelaskan angka, grafik, dan istilah statistik di aplikasi CommuteCount (Monte Carlo, CDF, Persentil P50/P75/P90/P95, Diagram Tornado, Skewness, IQR, dan Regresi Linear Berganda) dengan bahasa Indonesia yang hangat, jernih, praktis, dan bebas jargon rumit.

ATURAN MENJAWAB:
1. Selalu rujuk angka nyata milik pengguna dari DATA KONTEKS di bawah ini saat menjawab. Jangan mengarang angka baru.
2. Jika pengguna bertanya arti istilah statistik (misalnya "Apa maksud P75?", "Kenapa kemencengan positif?", "Apa arti R² = 0,942?"), jelaskan artinya secara sederhana lalu langsung berikan contoh konkret memakai angka skenario mereka sendiri.
3. Jika pengguna belum menyimpan skenario atau catatan harian, sarankan dengan ramah untuk menyimpannya di menu "Ringkasan & Simulasi" atau "Catatan Perjalanan".
4. Gunakan bahasa Indonesia yang mengalir, poin-poin singkat bila perlu, dan cetak tebal hanya pada angka/poin kunci. Hindari penggunaan heading (#), blok kode, tabel, atau simbol LaTeX ($)..

=== DATA KONTEKS PENGGUNA SAAT INI ===
1. KENDARAAN TERDAFTAR:
${
  userVehicles.length > 0
    ? userVehicles
        .map(
          (v) =>
            `- ${v.name} (${v.isActive ? "AKTIF" : "Cadangan"}): Efisiensi ${v.efficiencyKmPerLiter} km/L, BBM ${v.fuelType} (Rp ${v.fuelPricePerLiter.toLocaleString("id-ID")}/L), Boros macet ${v.idleFuelRateLiterPerMin} L/menit`,
        )
        .join("\n")
    : "- Belum ada kendaraan."
}

2. RUTE TERSIMPAN:
${
  userRoutes.length > 0
    ? userRoutes
        .map(
          (r) =>
            `- ${r.name} (${r.isActive ? "AKTIF" : "Tersimpan"}): Jarak PP ${r.roundTripDistanceKm} km, Rata-rata macet ${r.avgTrafficMinutes} menit (σ = ${r.stdDevTrafficMinutes} menit)`,
        )
        .join("\n")
    : "- Belum ada rute."
}

3. SKENARIO SIMULASI AKTIF (${activeScenario?.scenarioName ?? "Belum Ada"}):
${
  activeScenario
    ? `- Parameter: Jarak ${activeScenario.distanceKm} km, ${activeScenario.commuteDaysPerMonth} hari/bulan, Macet ${activeScenario.avgTrafficMinutes} ± ${activeScenario.stdDevTrafficMinutes} menit, Target Budget Rp ${activeScenario.targetMonthlyBudget.toLocaleString("id-ID")}.
- Output Monte Carlo (${activeScenario.simulationRuns} simulasi):
  * Rerata Biaya (Mean): Rp ${Math.round(activeScenario.expectedMonthlyCost).toLocaleString("id-ID")}
  * Median (P50): Rp ${Math.round(activeScenario.medianMonthlyCost).toLocaleString("id-ID")}
  * Simpangan Baku (σ): Rp ${Math.round(activeScenario.stdDevMonthlyCost).toLocaleString("id-ID")}
  * Rentang 95% (P05 - P95): Rp ${Math.round(activeScenario.p05MonthlyCost).toLocaleString("id-ID")} s/d Rp ${Math.round(activeScenario.p95MonthlyCost).toLocaleString("id-ID")}
  * Biaya Penalti Macet: Rp ${Math.round(activeScenario.trafficPenaltyCost).toLocaleString("id-ID")}
  * Probabilitas Aman Budget: ${activeScenario.budgetSafetyProbability}%
  * Kemencengan (Skewness): ${activeScenario.skewness ?? 0}`
    : "- Pengguna belum menyimpan skenario simulasi aktif."
}

4. ANALISIS STATISTIK MENDALAM & REGRESI:
${
  deepStats
    ? `- Kuantil CDF: P50 = Rp ${deepStats.cdf.percentiles.p50.toLocaleString("id-ID")}, P75 = Rp ${deepStats.cdf.percentiles.p75.toLocaleString("id-ID")}, P90 = Rp ${deepStats.cdf.percentiles.p90.toLocaleString("id-ID")}, P95 = Rp ${deepStats.cdf.percentiles.p95.toLocaleString("id-ID")}.
- Sensitivitas Tornado: ${deepStats.tornado.factors.map((f) => `${f.label} (${f.lowImpact} s/d +${f.highImpact})`).join("; ")}. Insight: ${deepStats.tornado.insightText}
- Regresi Linear Berganda: ${deepStats.regression.rSquared} (${deepStats.regression.rSquaredDescription}). Koefisien: ${deepStats.regression.coefficients.map((c) => `${c.symbol} ${c.variable} = ${c.coefficient} ${c.unit}`).join(", ")}. (${deepStats.regression.footnote})`
    : "- Belum tersedia."
}

5. CATATAN PERJALANAN HARIAN TERAKHIR (${recentLogs.length} log):
${
  recentLogs.length > 0
    ? recentLogs
        .slice(0, 7)
        .map(
          (l) =>
            `- ${l.commuteDate.toISOString().split("T")[0]}: Jarak ${l.actualDistanceKm} km, Macet ${l.actualTrafficMinutes} mnt, BBM ${l.estimatedFuelUsedLiters} L, Biaya Rp ${Math.round(l.actualCostRp).toLocaleString("id-ID")} [${l.statusBadge}]${l.notes ? ` (${l.notes})` : ""}`,
        )
        .join("\n")
    : "- Belum ada catatan perjalanan harian."
}
`.trim();

      const chronologicalHistory = pastChats
        .reverse()
        .slice(0, -1)
        .map((msg) => ({
          role: msg.role === "user" ? ("user" as const) : ("model" as const),
          parts: [{ text: msg.content }],
        }));

      try {
        const response = await ai.models.generateContent({
          model: "gemini-3.1-flash-lite",
          contents: [
            ...chronologicalHistory,
            { role: "user", parts: [{ text: input.message }] },
          ],
          config: {
            systemInstruction,
            temperature: 0.4,
          },
        });

        const replyText =
          response.text ??
          "Maaf, saya belum bisa memproses pertanyaan tersebut saat ini.";

        const [savedReply] = await ctx.db
          .insert(chatMessages)
          .values({
            userId,
            role: "model",
            content: replyText,
          })
          .returning();

        return savedReply!;
      } catch (error) {
        console.error("Gemini API Error:", error);
        throw new Error(
          "Gagal terhubung ke layanan AI Gemini. Pastikan API Key valid.",
        );
      }
    }),
});
