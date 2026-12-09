import type { RouterOutputs } from "@/trpc/react";

export type LogsDashboardData = RouterOutputs["logs"]["getDashboardData"];
export type UserRouteItem = LogsDashboardData["routes"][number];
export type UserVehicleItem = LogsDashboardData["vehicles"][number];
export type ActiveScenarioItem = LogsDashboardData["activeScenario"];
export type DailyLogRecord = LogsDashboardData["logs"][number];

export type CommuteVariance = "ON_TRACK" | "TRAFFIC_SPIKE" | "BELOW_FORECAST";

export interface MonthOption {
  id: string; // YYYY-MM
  label: string; // e.g. "Desember 2026"
  year: number;
  monthIndex: number; // 0-11
  totalDaysInMonth: number;
}

export interface ChartDayPoint {
  day: number;
  expectedCumulative: number;
  ciLower: number;
  ciUpper: number;
  actualCumulative: number | null;
}
