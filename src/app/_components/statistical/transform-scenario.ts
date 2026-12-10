import type { InferSelectModel } from "drizzle-orm";
import type { commuteScenarios, dailyLogs, vehicles } from "@/server/db/schema";
import type { StatisticalDashboardData } from "./types";

type ScenarioRow = InferSelectModel<typeof commuteScenarios> & {
  vehicle: Pick<
    InferSelectModel<typeof vehicles>,
    "efficiencyKmPerLiter" | "idleFuelRateLiterPerMin" | "fuelPricePerLiter"
  > | null;
};

type DailyLogRow = Pick<
  InferSelectModel<typeof dailyLogs>,
  "actualDistanceKm" | "actualTrafficMinutes" | "estimatedFuelUsedLiters"
>;

const formatRp = (val: number) =>
  `Rp ${Math.round(val).toLocaleString("id-ID")}`;

/**
 * Menghitung Regresi Linear Berganda (OLS 2 Prediktor: Jarak & Waktu_Macet)
 * Menggunakan aturan Cramer pada matriks normal X'X * beta = X'y
 */
function computeMultipleLinearRegression(
  logs: DailyLogRow[],
  fallbackEff: number,
  fallbackIdleRate: number,
  fallbackRSquared: number,
) {
  if (logs.length < 4) {
    return {
      b0: 0,
      b1: 1 / fallbackEff,
      b2: fallbackIdleRate,
      r2: fallbackRSquared,
      isFromActualLogs: false,
    };
  }

  const n = logs.length;
  let sumX1 = 0,
    sumX2 = 0,
    sumY = 0;
  for (const row of logs) {
    sumX1 += row.actualDistanceKm;
    sumX2 += row.actualTrafficMinutes;
    sumY += row.estimatedFuelUsedLiters;
  }

  const meanX1 = sumX1 / n;
  const meanX2 = sumX2 / n;
  const meanY = sumY / n;

  let s11 = 0,
    s22 = 0,
    s12 = 0,
    s1y = 0,
    s2y = 0,
    sst = 0;

  for (const row of logs) {
    const dx1 = row.actualDistanceKm - meanX1;
    const dx2 = row.actualTrafficMinutes - meanX2;
    const dy = row.estimatedFuelUsedLiters - meanY;

    s11 += dx1 * dx1;
    s22 += dx2 * dx2;
    s12 += dx1 * dx2;
    s1y += dx1 * dy;
    s2y += dx2 * dy;
    sst += dy * dy;
  }

  const det = s11 * s22 - s12 * s12;
  // Jika prediktor kolinear (misal jarak selalu sama persis), fallback ke parameter fisik kendaraan
  if (Math.abs(det) < 1e-9 || sst < 1e-9) {
    return {
      b0: 0,
      b1: 1 / fallbackEff,
      b2: fallbackIdleRate,
      r2: fallbackRSquared,
      isFromActualLogs: false,
    };
  }

  const b1 = (s1y * s22 - s2y * s12) / det;
  const b2 = (s2y * s11 - s1y * s12) / det;
  const b0 = meanY - b1 * meanX1 - b2 * meanX2;

  let sse = 0;
  for (const row of logs) {
    const pred = b0 + b1 * row.actualDistanceKm + b2 * row.actualTrafficMinutes;
    const err = row.estimatedFuelUsedLiters - pred;
    sse += err * err;
  }

  const r2 = Math.max(0, Math.min(0.999, 1 - sse / sst));

  return { b0, b1, b2, r2, isFromActualLogs: true };
}

export function buildStatisticalDashboard(
  scenario: ScenarioRow,
  logs: DailyLogRow[] = [],
): StatisticalDashboardData {
  const mean = scenario.expectedMonthlyCost;
  const median = scenario.medianMonthlyCost;
  const stdDev = scenario.stdDevMonthlyCost;
  const variance = Math.round(stdDev * stdDev);

  const p05 = Math.round(scenario.p05MonthlyCost);
  const p25 = Math.round(scenario.p25MonthlyCost ?? median - 0.6745 * stdDev);
  const p75 = Math.round(scenario.p75MonthlyCost ?? median + 0.6745 * stdDev);
  const p90 = Math.round(scenario.p90MonthlyCost ?? mean + 1.2816 * stdDev);
  const p95 = Math.round(scenario.p95MonthlyCost);

  const efficiency = scenario.vehicle?.efficiencyKmPerLiter ?? 45;
  const idleRate = scenario.vehicle?.idleFuelRateLiterPerMin ?? 0.015;
  const fuelPrice = scenario.vehicle?.fuelPricePerLiter ?? 10000;

  const reg = computeMultipleLinearRegression(
    logs,
    efficiency,
    idleRate,
    scenario.rSquared ?? 0.942,
  );

  // Sensitivitas Tornado berdasarkan koefisien regresi aktual/kendaraan
  const days = scenario.commuteDaysPerMonth;
  const trafficDeltaLow = Math.round(
    -scenario.stdDevTrafficMinutes *
      Math.max(reg.b2, idleRate) *
      fuelPrice *
      days,
  );
  const trafficDeltaHigh = Math.round(
    scenario.stdDevTrafficMinutes *
      1.2 *
      Math.max(reg.b2, idleRate) *
      fuelPrice *
      days,
  );

  const distanceDelta = Math.round(
    scenario.distanceKm *
      0.12 *
      Math.max(reg.b1, 1 / efficiency) *
      fuelPrice *
      days,
  );
  const fuelPriceDelta = Math.round(mean * 0.065);

  return {
    scenarioId: scenario.id,
    scenarioName: scenario.scenarioName,
    cdf: {
      activePercentile: "P75",
      percentiles: { p50: median, p75, p90, p95 },
      points: [
        { cost: Math.round(p05 * 0.78), probability: 0 },
        { cost: p05, probability: 5 },
        { cost: p25, probability: 25 },
        { cost: median, probability: 50, percentileLabel: "P50" },
        { cost: p75, probability: 75, percentileLabel: "P75" },
        { cost: p90, probability: 90, percentileLabel: "P90" },
        { cost: p95, probability: 95, percentileLabel: "P95" },
        { cost: Math.round(p95 * 1.12), probability: 100 },
      ],
    },
    tornado: {
      factors: [
        {
          id: "traffic-variability",
          label: "Variabilitas Waktu Macet",
          lowImpact: trafficDeltaLow,
          highImpact: trafficDeltaHigh,
        },
        {
          id: "daily-distance",
          label: "Jarak Harian",
          lowImpact: -distanceDelta,
          highImpact: distanceDelta,
        },
        {
          id: "fuel-price",
          label: "Harga BBM",
          lowImpact: -fuelPriceDelta,
          highImpact: fuelPriceDelta,
        },
      ],
      insightText:
        Math.abs(trafficDeltaHigh) >= distanceDelta
          ? "Ketidakpastian kemacetan paling memengaruhi varians biaya."
          : "Variasi jarak tempuh harian menjadi faktor paling dominan.",
    },
    descriptiveStats: [
      {
        id: "mean",
        label: "Rata-Rata Biaya",
        value: formatRp(mean),
        interpretation: "Perkiraan biaya bulanan secara umum",
      },
      {
        id: "median",
        label: "Nilai Tengah",
        value: formatRp(median),
        interpretation: "Titik tengah dari seluruh hasil simulasi",
      },
      {
        id: "std-dev",
        label: "Selisih Naik-Turun",
        value: formatRp(stdDev),
        interpretation: "Seberapa jauh biaya bisa bergeser dari rata-rata",
      },
      {
        id: "variance",
        label: "Tingkat Variasi",
        value: `${variance.toLocaleString("id-ID")} Rp²`,
        interpretation: "Ukuran penyebaran biaya (dalam kuadrat)",
      },
      {
        id: "skewness",
        label: "Kecenderungan Biaya",
        value:
          scenario.skewness != null
            ? `${scenario.skewness >= 0 ? "+" : ""}${scenario.skewness.toFixed(2).replace(".", ",")}`
            : "+0,00",
        interpretation:
          (scenario.skewness ?? 0) > 0
            ? "Lebih sering lebih mahal"
            : "Cukup seimbang",
      },
      {
        id: "iqr",
        label: "Kisaran Biaya Normal",
        value: formatRp(p75 - p25),
        interpretation: `Rp ${p25.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} – Rp ${p75.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      },
      {
        id: "ci-95",
        label: "Kisaran Aman (95%)",
        value: `Rp ${Math.round(p05 / 1000)} rb – Rp ${Math.round(p95 / 1000)} rb`,
        interpretation: "Batas perkiraan terendah hingga tertinggi",
      },
    ],
    regression: {
      equationLines: ["BBM (L) = β₀ + β₁(Jarak)", "+ β₂(Waktu_Macet) + ε"],
      rSquared: `R² = ${reg.r2.toFixed(3).replace(".", ",")}`,
      rSquaredValue: reg.r2,
      rSquaredDescription: `${(reg.r2 * 100).toFixed(1).replace(".", ",")}% variasi pengamatan dapat dijelaskan`,
      isCalibratedFromLogs: reg.isFromActualLogs,
      sampleSize: logs.length,
      coefficients: [
        {
          symbol: "β₀",
          variable: "Intersep",
          coefficient: reg.b0.toFixed(3).replace(".", ","),
          unit: "L",
        },
        {
          symbol: "β₁",
          variable: "Jarak",
          coefficient: reg.b1.toFixed(4).replace(".", ","),
          unit: "L/km",
        },
        {
          symbol: "β₂",
          variable: "Waktu_Macet",
          coefficient: reg.b2.toFixed(4).replace(".", ","),
          unit: "L/menit",
        },
      ],
      footnote: reg.isFromActualLogs
        ? `Model dikalibrasi otomatis dari ${logs.length} catatan perjalanan aktual Anda. ε mencakup faktor eksternal tak teramati.`
        : "Menggunakan parameter spesifikasi kendaraan (minimal 4 catatan harian untuk kalibrasi OLS otomatis).",
    },
  };
}
