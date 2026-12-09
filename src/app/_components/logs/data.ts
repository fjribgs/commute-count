import * as ss from "simple-statistics";
import type {
  ActiveScenarioItem,
  ChartDayPoint,
  DailyLogRecord,
  MonthOption,
  UserRouteItem,
  UserVehicleItem,
} from "./types";

const MONTH_NAMES_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const SHORT_MONTH_NAMES_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

export function formatRupiahNumber(value: number): string {
  return Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export function getMonthKeyFromDate(dateInput: Date | string): string {
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export function getDayOfMonthUTC(dateInput: Date | string): number {
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  return d.getUTCDate();
}

export function formatDateLabelId(dateInput: Date | string): string {
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return String(dateInput);
  const day = String(d.getUTCDate()).padStart(2, "0");
  const month = SHORT_MONTH_NAMES_ID[d.getUTCMonth()] ?? "";
  const year = d.getUTCFullYear();
  return `${day} ${month} ${year}`;
}

export function buildMonthOption(monthKey: string): MonthOption {
  const [yearStr, monthStr] = monthKey.split("-");
  const year = Number(yearStr) || new Date().getFullYear();
  const monthNum = Number(monthStr) || new Date().getMonth() + 1;
  const monthIndex = Math.min(Math.max(monthNum - 1, 0), 11);
  const totalDaysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const monthName = MONTH_NAMES_ID[monthIndex] ?? "";

  return {
    id: `${year}-${String(monthIndex + 1).padStart(2, "0")}`,
    label: `${monthName} ${year}`,
    year,
    monthIndex,
    totalDaysInMonth,
  };
}

export function getAvailableMonths(logs: DailyLogRecord[]): MonthOption[] {
  const now = new Date();
  const currentKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const keys = new Set<string>([currentKey]);

  for (const log of logs) {
    keys.add(getMonthKeyFromDate(log.commuteDate));
  }

  return Array.from(keys)
    .sort((a, b) => b.localeCompare(a))
    .map(buildMonthOption);
}

export function calculateDailyFuelAndCost(params: {
  distanceKm: number;
  trafficMinutes: number;
  vehicle: UserVehicleItem;
}): { fuelLiters: number; costRp: number } {
  const { distanceKm, trafficMinutes, vehicle } = params;
  const baseFuel = distanceKm / Math.max(0.1, vehicle.efficiencyKmPerLiter);
  const idleFuel = trafficMinutes * vehicle.idleFuelRateLiterPerMin;
  const fuelLiters = Number((baseFuel + idleFuel).toFixed(2));
  const costRp = Math.round(fuelLiters * vehicle.fuelPricePerLiter);

  return { fuelLiters, costRp };
}

export function calculateEmpiricalTrafficStats(logs: DailyLogRecord[]): {
  count: number;
  meanMins: number;
  stdDevMins: number;
} {
  if (logs.length === 0) {
    return { count: 0, meanMins: 0, stdDevMins: 0 };
  }

  const delays = logs.map((log) => log.actualTrafficMinutes);
  const meanMins = ss.mean(delays);
  const stdDevMins = delays.length >= 2 ? ss.sampleStandardDeviation(delays) : 0;

  return {
    count: logs.length,
    meanMins,
    stdDevMins,
  };
}

export function buildCumulativeSeries(params: {
  month: MonthOption;
  logs: DailyLogRecord[];
  activeRoute: UserRouteItem | null;
  activeVehicle: UserVehicleItem | null;
  activeScenario: ActiveScenarioItem;
}): ChartDayPoint[] {
  const { month, logs, activeRoute, activeVehicle, activeScenario } = params;

  const sortedLogs = [...logs].sort(
    (a, b) => getDayOfMonthUTC(a.commuteDate) - getDayOfMonthUTC(b.commuteDate),
  );

  const maxLoggedDay =
    sortedLogs.length > 0
      ? Math.max(...sortedLogs.map((log) => getDayOfMonthUTC(log.commuteDate)))
      : 0;

  const dailyCostByDay = new Map<number, number>();
  for (const log of sortedLogs) {
    const day = getDayOfMonthUTC(log.commuteDate);
    dailyCostByDay.set(day, (dailyCostByDay.get(day) ?? 0) + log.actualCostRp);
  }

  // Hitung ekspektasi & ketidakpastian bulanan dari Rute & Kendaraan aktif (atau skenario aktif)
  const commuteDays = activeScenario?.commuteDaysPerMonth ?? 22;

  let expectedMonthlyCost = 0;
  let monthlyStdCost = 0;

  if (activeRoute && activeVehicle) {
    const { costRp: dailyExpectedCost } = calculateDailyFuelAndCost({
      distanceKm: activeRoute.roundTripDistanceKm,
      trafficMinutes: activeRoute.avgTrafficMinutes,
      vehicle: activeVehicle,
    });
    const matchesScenario =
      activeScenario?.routeId === activeRoute.id &&
      activeScenario?.vehicleId === activeVehicle.id;

    expectedMonthlyCost = matchesScenario
      ? activeScenario.expectedMonthlyCost
      : dailyExpectedCost * commuteDays;

    const dailyStdRp =
      activeVehicle.idleFuelRateLiterPerMin *
      activeRoute.stdDevTrafficMinutes *
      activeVehicle.fuelPricePerLiter;
    monthlyStdCost = matchesScenario
      ? activeScenario.stdDevMonthlyCost
      : Math.max(dailyStdRp * Math.sqrt(commuteDays), expectedMonthlyCost * 0.08);
  } else if (activeScenario) {
    expectedMonthlyCost = activeScenario.expectedMonthlyCost;
    monthlyStdCost = activeScenario.stdDevMonthlyCost;
  }

  const points: ChartDayPoint[] = [];
  let runningActual = 0;

  for (let day = 1; day <= month.totalDaysInMonth; day += 1) {
    const progress = (day - 1) / Math.max(1, month.totalDaysInMonth - 1);
    const expectedCumulative = Math.round(progress * expectedMonthlyCost);
    const halfBand = Math.round(
      1.96 * monthlyStdCost * Math.sqrt(Math.max(progress, 0.04)),
    );

    const dayCost = dailyCostByDay.get(day);
    if (dayCost !== undefined) {
      runningActual += dayCost;
    }

    const hasActualUpToHere = maxLoggedDay > 0 && day <= maxLoggedDay;

    points.push({
      day,
      expectedCumulative,
      ciLower: Math.max(0, expectedCumulative - halfBand),
      ciUpper: expectedCumulative + halfBand,
      actualCumulative: hasActualUpToHere
        ? day === 1 && dayCost === undefined
          ? 0
          : runningActual
        : null,
    });
  }

  return points;
}
