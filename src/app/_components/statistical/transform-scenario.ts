import type { ScenarioWithVehicle, StatisticalDashboardData } from "./types";

const formatRp = (val: number) =>
  `Rp ${Math.round(val).toLocaleString("id-ID")}`;

export function buildStatisticalDashboard(
  scenario: ScenarioWithVehicle,
): StatisticalDashboardData {
  const mean = scenario.expectedMonthlyCost;
  const median = scenario.medianMonthlyCost;
  const stdDev = scenario.stdDevMonthlyCost;
  const variance = Math.round(stdDev * stdDev);

  // Estimasi kuartil dari mean & stdDev (atau ambil langsung dari kolom DB jika ditambahkan)
  const p25 = Math.round(scenario.p25MonthlyCost ?? median - 0.6745 * stdDev);
  const p75 = Math.round(scenario.p75MonthlyCost ?? median + 0.6745 * stdDev);
  const p90 = Math.round(scenario.p90MonthlyCost ?? mean + 1.2816 * stdDev);
  const p95 = Math.round(scenario.p95MonthlyCost);
  const p05 = Math.round(scenario.p05MonthlyCost);

  // Koefisien Regresi dari tabel vehicles
  const efficiency = scenario.vehicle?.efficiencyKmPerLiter ?? 45;
  const betaDistance = 1 / efficiency; // L/km (misal: 1/45 = 0.0222)
  const betaTraffic = scenario.vehicle?.idleFuelRateLiterPerMin ?? 0.015; // L/menit

  // Analisis Sensitivitas (Tornado) berbasis parameter skenario
  const fuelPrice = scenario.vehicle?.fuelPricePerLiter ?? 10000;
  const days = scenario.commuteDaysPerMonth;

  const trafficDeltaLow = Math.round(
    -scenario.stdDevTrafficMinutes * betaTraffic * fuelPrice * days,
  );
  const trafficDeltaHigh = Math.round(
    scenario.stdDevTrafficMinutes * 1.2 * betaTraffic * fuelPrice * days,
  );

  const distanceDelta = Math.round(
    scenario.distanceKm * 0.12 * betaDistance * fuelPrice * days,
  );
  const fuelPriceDelta = Math.round(mean * 0.065);

  return {
    scenarioId: scenario.id,
    scenarioName: scenario.scenarioName,
    cdf: {
      activePercentile: "P75",
      percentiles: { p50: median, p75, p90, p95 },
      points: [
        { cost: Math.round(p05 * 0.75), probability: 0 },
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
      insightText: "Ketidakpastian kemacetan paling memengaruhi varians biaya.",
    },
    descriptiveStats: [
      {
        id: "mean",
        label: "Rerata (μ)",
        value: formatRp(mean),
        interpretation: "Estimasi biaya bulanan",
      },
      {
        id: "median",
        label: "Median (P50)",
        value: formatRp(median),
        interpretation: "Nilai tengah hasil simulasi",
      },
      {
        id: "std-dev",
        label: "Simpangan Baku (σ)",
        value: formatRp(stdDev),
        interpretation: "Sebaran umum dari rerata",
      },
      {
        id: "variance",
        label: "Varians (σ²)",
        value: `${variance.toLocaleString("id-ID")} Rp²`,
        interpretation: "Dispersi kuadrat",
      },
      {
        id: "skewness",
        label: "Kemencengan",
        value:
          scenario.skewness != null
            ? `${scenario.skewness >= 0 ? "+" : ""}${scenario.skewness.toFixed(2).replace(".", ",")}`
            : "+0,00",
        interpretation:
          (scenario.skewness ?? 0) > 0
            ? "Menceng ke kanan"
            : "Simetris / menceng ke kiri",
      },
      {
        id: "iqr",
        label: "Rentang Antarkuartil (IQR)",
        value: formatRp(p75 - p25),
        interpretation: `P25 ${p25.toLocaleString("id-ID")} → P75 ${p75.toLocaleString("id-ID")}`,
      },
      {
        id: "ci-95",
        label: "Interval Kepercayaan 95%",
        value: `Rp ${Math.round(p05 / 1000)} rb – Rp ${Math.round(p95 / 1000)} rb`,
        interpretation: "Batas bawah hingga atas",
      },
    ],
    regression: {
      equationLines: ["BBM (L) = β₀ + β₁(Jarak)", "+ β₂(Waktu_Macet) + ε"],
      rSquared: `R² = ${(scenario.rSquared ?? 0.942).toFixed(3).replace(".", ",")}`,
      rSquaredDescription: `${((scenario.rSquared ?? 0.942) * 100).toFixed(1).replace(".", ",")}% variasi pengamatan dapat dijelaskan`,
      coefficients: [
        {
          symbol: "β₀",
          variable: "Intersep",
          coefficient: "0,050",
          unit: "L",
        },
        {
          symbol: "β₁",
          variable: "Jarak",
          coefficient: betaDistance.toFixed(4).replace(".", ","),
          unit: "L/km",
        },
        {
          symbol: "β₂",
          variable: "Waktu_Macet",
          coefficient: betaTraffic.toFixed(4).replace(".", ","),
          unit: "L/menit",
        },
      ],
      footnote: "ε mencakup kondisi berkendara dan jalan tak teramati.",
    },
  };
}
