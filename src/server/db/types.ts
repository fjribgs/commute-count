import type { InferSelectModel } from "drizzle-orm";
import type { commuteScenarios, dailyLogs, routes, vehicles } from "./schema";

export type VehicleSelect = InferSelectModel<typeof vehicles>;
export type RouteSelect = InferSelectModel<typeof routes>;
export type CommuteScenarioSelect = InferSelectModel<typeof commuteScenarios>;
export type DailyLogSelect = InferSelectModel<typeof dailyLogs>;