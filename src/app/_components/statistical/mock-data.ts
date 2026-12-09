import type { ScenarioWithVehicle } from "./types";

export const MOCK_SCENARIO_ROW: ScenarioWithVehicle = {
  id: "scn-001",
  userId: "user-001",
  vehicleId: "veh-001",
  routeId: "rte-001",
  scenarioName: "Skenario Kuliah November",
  isCurrentActive: true,

  // Snapshot input
  distanceKm: 24.5,
  commuteDaysPerMonth: 22,
  avgTrafficMinutes: 35,
  stdDevTrafficMinutes: 12,
  variabilityLevel: "MEDIUM",
  targetMonthlyBudget: 300000,
  simulationRuns: 5000,

  // Ringkasan output Monte Carlo
  expectedMonthlyCost: 285400,
  medianMonthlyCost: 281900,
  stdDevMonthlyCost: 27300,
  p05MonthlyCost: 245000,
  p25MonthlyCost: 265200, // <-- Tambahkan ini
  p75MonthlyCost: 302000, // <-- Tambahkan ini
  p90MonthlyCost: 323000, // <-- Tambahkan ini
  p95MonthlyCost: 335000,
  trafficPenaltyCost: 42000,
  budgetSafetyProbability: 73.5,
  skewness: 0.42,
  rSquared: 0.942,

  createdAt: new Date(),
  updatedAt: new Date(),

  // Relasi vehicle dari tabel vehicles
  vehicle: {
    efficiencyKmPerLiter: 45.0,
    idleFuelRateLiterPerMin: 0.0274,
    fuelPricePerLiter: 10000,
  },
};