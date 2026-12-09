"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Route } from "lucide-react";
import { useNavigationLoader } from "@/components/navigation-loader";
import { api } from "@/trpc/react";
import BayesianBanner from "./bayesian-banner";
import CommuteHistoryTable from "./commute-history-table";
import CumulativeCostChart from "./cumulative-cost-chart";
import {
  buildCumulativeSeries,
  calculateEmpiricalTrafficStats,
  formatDateLabelId,
  getAvailableMonths,
  getMonthKeyFromDate,
} from "./data";
import HeaderSection from "./header-section";
import LogCommuteModal from "./log-commute-modal";

export default function LogsView() {
  const [data] = api.logs.getDashboardData.useSuspenseQuery();
  const utils = api.useUtils();
  const { startLoading, stopLoading, finishWithToast } = useNavigationLoader();

  const availableMonths = React.useMemo(
    () => getAvailableMonths(data.logs),
    [data.logs],
  );

  const [selectedMonthId, setSelectedMonthId] = React.useState<string>(
    () => availableMonths[0]?.id ?? "",
  );
  const [recalibratedMonths, setRecalibratedMonths] = React.useState<
    Record<string, boolean>
  >({});
  const [isLogModalOpen, setIsLogModalOpen] = React.useState(false);

  React.useEffect(() => {
    if (
      availableMonths.length > 0 &&
      !availableMonths.some((m) => m.id === selectedMonthId)
    ) {
      setSelectedMonthId(availableMonths[0]!.id);
    }
  }, [availableMonths, selectedMonthId]);

  const selectedMonth = React.useMemo(
    () =>
      availableMonths.find((m) => m.id === selectedMonthId) ??
      availableMonths[0],
    [availableMonths, selectedMonthId],
  );

  const monthLogs = React.useMemo(() => {
    if (!selectedMonth) return [];
    return data.logs.filter(
      (log) => getMonthKeyFromDate(log.commuteDate) === selectedMonth.id,
    );
  }, [data.logs, selectedMonth]);

  const activeRoute = React.useMemo(
    () => data.routes.find((r) => r.isActive) ?? data.routes[0] ?? null,
    [data.routes],
  );

  const activeVehicle = React.useMemo(
    () => data.vehicles.find((v) => v.isActive) ?? data.vehicles[0] ?? null,
    [data.vehicles],
  );

  const empiricalStats = React.useMemo(
    () => calculateEmpiricalTrafficStats(monthLogs),
    [monthLogs],
  );

  const chartPoints = React.useMemo(() => {
    if (!selectedMonth) return [];
    return buildCumulativeSeries({
      month: selectedMonth,
      logs: monthLogs,
      activeRoute,
      activeVehicle,
      activeScenario: data.activeScenario,
    });
  }, [selectedMonth, monthLogs, activeRoute, activeVehicle, data.activeScenario]);

  const recalibrateMutation = api.logs.recalibrateModel.useMutation({
    onMutate: () => {
      startLoading();
    },
    onSuccess: async (res) => {
      if (selectedMonth) {
        setRecalibratedMonths((prev) => ({
          ...prev,
          [selectedMonth.id]: true,
        }));
      }
      await Promise.all([
        utils.logs.getDashboardData.invalidate(),
        utils.commute.getRoutes.invalidate(),
        utils.commute.getActiveContext.invalidate(),
      ]);
      finishWithToast(
        `Model rute "${res.updatedRoute?.name ?? ""}" dikalibrasi ke μ = ${res.calibratedMean} mnt, σ = ${res.calibratedStdDev} mnt.`,
      );
    },
    onError: (error) => {
      finishWithToast(error.message || "Gagal mengkalibrasi ulang model.");
    },
    onSettled: () => {
      stopLoading();
    },
  });

  if (!selectedMonth) return null;

  const hasSetupProfile = data.routes.length > 0 && data.vehicles.length > 0;
  const isRecalibrated = Boolean(recalibratedMonths[selectedMonth.id]);

  const handleRecalibrate = () => {
    if (!activeRoute) return;
    recalibrateMutation.mutate({
      month: selectedMonth.id,
      routeId: activeRoute.id,
    });
  };

  const handleExportCsv = () => {
    const header = [
      "Tanggal",
      "Rute",
      "Kendaraan",
      "Jarak (km)",
      "Macet Aktual (mnt)",
      "Est. BBM (L)",
      "Biaya Aktual (Rp)",
      "Varians",
      "Catatan",
    ];

    const rows = monthLogs.map((entry) => [
      `"${formatDateLabelId(entry.commuteDate)}"`,
      `"${entry.route?.name ?? "-"}"`,
      `"${entry.vehicle?.name ?? "-"}"`,
      entry.actualDistanceKm,
      entry.actualTrafficMinutes,
      entry.estimatedFuelUsedLiters.toFixed(2),
      entry.actualCostRp,
      `"${entry.statusBadge}"`,
      `"${(entry.notes ?? "").replace(/"/g, '""')}"`,
    ]);

    const csvContent = [header.join(","), ...rows.map((r) => r.join(","))].join(
      "\n",
    );
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `catatan-perjalanan-${selectedMonth.id}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    finishWithToast(`Berhasil mengunduh catatan-perjalanan-${selectedMonth.id}.csv`);
  };

  return (
    <div className="space-y-5">
      <HeaderSection
        months={availableMonths}
        selectedMonth={selectedMonth}
        loggedCount={monthLogs.length}
        canLog={hasSetupProfile}
        onSelectMonth={setSelectedMonthId}
        onOpenLogModal={() => setIsLogModalOpen(true)}
      />

      {!hasSetupProfile && (
        <section className="border-orange-md bg-orange-sm/40 flex flex-col justify-between gap-4 rounded-2xl border p-6 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <div className="bg-orange-sm text-orange-lg flex size-10 shrink-0 items-center justify-center rounded-xl">
              <Route className="size-5" />
            </div>
            <div>
              <h2 className="text-orange-2xl text-sm font-semibold">
                Lengkapi Profil Kendaraan &amp; Rute Terlebih Dahulu
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Sesuai alur kerja aplikasi, tambahkan minimal 1 kendaraan dan 1
                rute di halaman Rute &amp; Kendaraan sebelum mencatat perjalanan
                harian.
              </p>
            </div>
          </div>

          <Link
            href="/vehicles"
            className="bg-orange-lg hover:bg-orange-lg/90 text-orange-2xl inline-flex h-9.5 shrink-0 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold transition"
          >
            <span>Buka Rute &amp; Kendaraan</span>
            <ArrowRight className="size-3.5" />
          </Link>
        </section>
      )}

      <BayesianBanner
        daysLogged={empiricalStats.count}
        actualMeanMins={empiricalStats.meanMins}
        actualStdMins={empiricalStats.stdDevMins}
        targetRoute={activeRoute}
        isRecalibrated={isRecalibrated}
        isRecalibrating={recalibrateMutation.isPending}
        onRecalibrate={handleRecalibrate}
      />

      <CumulativeCostChart
        monthLabel={selectedMonth.label}
        totalDaysInMonth={selectedMonth.totalDaysInMonth}
        points={chartPoints}
      />

      <CommuteHistoryTable
        logs={monthLogs}
        onExportCsv={handleExportCsv}
      />

      <LogCommuteModal
        open={isLogModalOpen}
        monthId={selectedMonth.id}
        routes={data.routes}
        vehicles={data.vehicles}
        onOpenChange={setIsLogModalOpen}
      />
    </div>
  );
}
