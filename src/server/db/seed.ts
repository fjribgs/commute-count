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

  // 1. seed vehicles data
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
        isActive: true,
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

  // 2. seed routes data
  const insertedRoutes = await db
    .insert(routes)
    .values([
      {
        userId: targetUser.id,
        name: "Cileunyi – Kampus UPI",
        roundTripDistanceKm: 24,
        avgTrafficMinutes: 25,
        stdDevTrafficMinutes: 15,
        isActive: true,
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
  const ruteAlternatif = insertedRoutes[1]!;
  console.log(`🗺️  ${insertedRoutes.length} rute berhasil ditambahkan.`);

  // 3. seed active scenario data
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
      p25MonthlyCost: 265200,
      p75MonthlyCost: 302000,
      p90MonthlyCost: 323000,
      p95MonthlyCost: 335000,
      trafficPenaltyCost: 75200,
      budgetSafetyProbability: 78.4,
      skewness: 0.42,
      rSquared: 0.942,
    })
    .returning();

  console.log(`📊 Skenario aktif "${activeScenario!.scenarioName}" dibuat.`);

  // 4. Seed Daily Logs
  const rawTrips = [
    { daysAgo: 14, route: ruteKampus, dist: 24.0, traffic: 22, refuel: 30000, note: "Berangkat pagi lancar" },
    { daysAgo: 13, route: ruteKampus, dist: 24.2, traffic: 38, refuel: null, note: "Macet di Cibiru" },
    { daysAgo: 12, route: ruteKampus, dist: 24.0, traffic: 19, refuel: null, note: "Kuliah siang, jalan lengang" },
    { daysAgo: 11, route: ruteAlternatif, dist: 28.0, traffic: 14, refuel: 25000, note: "Lewat lingkar alternatif" },
    { daysAgo: 10, route: ruteKampus, dist: 24.5, traffic: 46, refuel: null, note: "Hujan deras sore hari" },
    { daysAgo: 7, route: ruteKampus, dist: 24.0, traffic: 26, refuel: null, note: "Normal" },
    { daysAgo: 6, route: ruteKampus, dist: 24.0, traffic: 31, refuel: 30000, note: "Isi Pertalite full" },
    { daysAgo: 5, route: ruteAlternatif, dist: 28.2, traffic: 11, refuel: null, note: "Jalur alternatif lancar" },
    { daysAgo: 4, route: ruteKampus, dist: 24.1, traffic: 52, refuel: null, note: "Ada perbaikan jalan" },
    { daysAgo: 3, route: ruteKampus, dist: 24.0, traffic: 20, refuel: null, note: "Berangkat lebih awal" },
    { daysAgo: 2, route: ruteKampus, dist: 24.3, traffic: 28, refuel: 25000, note: "Macet ringan pulang" },
    { daysAgo: 1, route: ruteKampus, dist: 24.0, traffic: 24, refuel: null, note: "Kondisi lalu lintas standar" },
  ];

  const now = new Date();
  const dailyLogRows = rawTrips.map((trip) => {
    const date = new Date(now);
    date.setDate(now.getDate() - trip.daysAgo);
    date.setHours(8, 0, 0, 0);

    // Simulasi konsumsi bensin aktual dengan sedikit noise alami (±3%)
    const baseFuel =
      trip.dist / beat.efficiencyKmPerLiter +
      trip.traffic * beat.idleFuelRateLiterPerMin;
    const noiseFactor = 1 + ((trip.daysAgo % 3) - 1) * 0.025;
    const fuelUsed = Number((baseFuel * noiseFactor).toFixed(4));
    const costRp = Math.round(fuelUsed * beat.fuelPricePerLiter);

    return {
      userId: targetUser!.id,
      scenarioId: activeScenario!.id,
      routeId: trip.route.id,
      vehicleId: beat.id,
      commuteDate: date,
      actualDistanceKm: trip.dist,
      actualTrafficMinutes: trip.traffic,
      estimatedFuelUsedLiters: fuelUsed,
      actualCostRp: costRp,
      actualRefuelCostRp: trip.refuel,
      statusBadge: trip.traffic > 35 ? "TRAFFIC_SPIKE" : "ON_TRACK",
      notes: trip.note,
    };
  });

  await db.insert(dailyLogs).values(dailyLogRows);
  console.log(`📝 ${dailyLogRows.length} catatan daily logs berhasil ditambahkan.`);

  console.log("✅ Seeding selesai!");
  process.exit(0);
}

seed().catch((err) => {
  console.error("❌ Gagal melakukan seeding:", err);
  process.exit(1);
});