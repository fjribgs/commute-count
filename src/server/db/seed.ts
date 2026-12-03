import { eq } from "drizzle-orm";
import { db } from "./index";
import {
  commuteScenarios,
  dailyLogs,
  routes,
  user,
  vehicles,
} from "./schema";

async function seed() {
  console.log("🌱 Memulai proses seeding database CommuteCount...");

  let targetUser = await db.query.user.findFirst();

  if (!targetUser) {
    const [createdUser] = await db
      .insert(user)
      .values({
        name: "Rafi Islami Pasha",
        email: "rafiislamipasha27@gmail.com",
        emailVerified: true,
      })
      .returning();
    targetUser = createdUser!;
    console.log(`👤 User demo dibuat: ${targetUser.email}`);
  } else {
    console.log(`👤 Menggunakan user existing: ${targetUser.email}`);
  }

  await db.delete(dailyLogs).where(eq(dailyLogs.userId, targetUser.id));
  await db
    .delete(commuteScenarios)
    .where(eq(commuteScenarios.userId, targetUser.id));
  await db.delete(routes).where(eq(routes.userId, targetUser.id));
  await db.delete(vehicles).where(eq(vehicles.userId, targetUser.id));

  // 1. Seed Data Kendaraan (Page 3: Kendaraan Saya)
  const insertedVehicles = await db
    .insert(vehicles)
    .values([
      {
        userId: targetUser.id,
        name: "Honda Beat",
        subtitle: "Kendaraan harian",
        vehicleType: "MOTORCYCLE",
        efficiencyKmPerLiter: 45.0,
        fuelType: "Pertalite",
        fuelPricePerLiter: 10000,
        idleFuelRateLiterPerMin: 0.015,
        isActive: true, // Utama
      },
      {
        userId: targetUser.id,
        name: "Honda Vario 160",
        subtitle: "Kendaraan akhir pekan",
        vehicleType: "MOTORCYCLE",
        efficiencyKmPerLiter: 40.0,
        fuelType: "Pertamax",
        fuelPricePerLiter: 12100,
        idleFuelRateLiterPerMin: 0.018,
        isActive: false,
      },
    ])
    .returning();

  const beat = insertedVehicles[0]!;
  console.log(`🏍️  ${insertedVehicles.length} kendaraan berhasil ditambahkan.`);

  // 2. Seed Data Rute (Page 3: Rute Perjalanan Tersimpan)
  const insertedRoutes = await db
    .insert(routes)
    .values([
      {
        userId: targetUser.id,
        name: "Cileunyi – Kampus UPI",
        roundTripDistanceKm: 24,
        avgTrafficMinutes: 25,
        stdDevTrafficMinutes: 15,
        isActive: true, // Aktif
      },
      {
        userId: targetUser.id,
        name: "Lingkar Alternatif",
        roundTripDistanceKm: 28,
        avgTrafficMinutes: 12,
        stdDevTrafficMinutes: 9,
        isActive: false,
      },
      {
        userId: targetUser.id,
        name: "Rute Kota Akhir Pekan",
        roundTripDistanceKm: 16,
        avgTrafficMinutes: 18,
        stdDevTrafficMinutes: 10,
        isActive: false,
      },
    ])
    .returning();

  const ruteKampus = insertedRoutes[0]!;
  console.log(`🗺️  ${insertedRoutes.length} rute berhasil ditambahkan.`);

  // 3. Seed Skenario Aktif (untuk keterkaitan data dengan halaman lain)
  const [activeScenario] = await db
    .insert(commuteScenarios)
    .values({
      userId: targetUser.id,
      vehicleId: beat.id,
      routeId: ruteKampus.id,
      scenarioName: "Honda Beat · Rute Kampus",
      isCurrentActive: true,
      distanceKm: 24,
      commuteDaysPerMonth: 22,
      avgTrafficMinutes: 25,
      stdDevTrafficMinutes: 15,
      variabilityLevel: "MEDIUM",
      targetMonthlyBudget: 300000,
      simulationRuns: 5000,
      expectedMonthlyCost: 285400,
      medianMonthlyCost: 281900,
      stdDevMonthlyCost: 27300,
      p05MonthlyCost: 245000,
      p95MonthlyCost: 335000,
      trafficPenaltyCost: 75200,
      budgetSafetyProbability: 78.4,
      skewness: 0.42,
      rSquared: 0.942,
    })
    .returning();

  console.log(`📊 Skenario aktif "${activeScenario!.scenarioName}" dibuat.`);
  console.log("✅ Seeding selesai!");
  process.exit(0);
}

seed().catch((err) => {
  console.error("❌ Gagal melakukan seeding:", err);
  process.exit(1);
});