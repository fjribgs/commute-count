import type {
  CommuteScenarioSelect,
  VehicleSelect,
} from "@/server/db/types";

// Tipe input mentah dari database (relasi scenario + vehicle)
export type ScenarioWithVehicle = CommuteScenarioSelect & {
  vehicle: Pick<
    VehicleSelect,
    "efficiencyKmPerLiter" | "idleFuelRateLiterPerMin" | "fuelPricePerLiter"
  > | null;
};

// Tipe output siap render untuk UI (tetap pertahankan struktur UI agar komponen bersih)
export interface CdfDataPoint {
  cost: number;
  probability: number;
  percentileLabel?: "P50" | "P75" | "P90" | "P95";
}

export interface CdfSummary {
  points: CdfDataPoint[];
  percentiles: {
    p50: number;
    p75: number;
    p90: number;
    p95: number;
  };
  activePercentile: "P50" | "P75" | "P90" | "P95";
}

export interface TornadoFactor {
  id: string;
  label: string;
  lowImpact: number;
  highImpact: number;
}

export interface TornadoSummary {
  factors: TornadoFactor[];
  insightText: string;
}

export interface DescriptiveStatRow {
  id: string;
  label: string;
  value: string;
  interpretation: string;
}

export interface RegressionCoefficient {
  symbol: string;
  variable: string;
  coefficient: string;
  unit: string;
}

export interface RegressionSummary {
  equationLines: [string, string];
  rSquared: string;
  rSquaredValue: number;
  rSquaredDescription: string;
  isCalibratedFromLogs: boolean;
  sampleSize: number;
  coefficients: RegressionCoefficient[];
  footnote: string;
}

export interface StatisticalDashboardData {
  scenarioId: string;
  scenarioName: string;
  cdf: CdfSummary;
  tornado: TornadoSummary;
  descriptiveStats: DescriptiveStatRow[];
  regression: RegressionSummary;
}