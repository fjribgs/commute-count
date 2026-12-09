"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Info } from "lucide-react";
import * as ss from "simple-statistics";
import { useNavigationLoader } from "@/components/navigation-loader";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { api, type RouterOutputs } from "@/trpc/react";

type VehicleItem = RouterOutputs["commute"]["getVehicles"][number];
type RouteItem = RouterOutputs["commute"]["getRoutes"][number];

interface RouteSimulationStats {
  meanMonthlyCost: number;
  varianceCost: number;
  stdDevCost: number;
  stabilityScore: number;
}

const COMMUTE_DAYS = 22;
const SIMULATION_RUNS = 5000;

const formatRupiah = (amount: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Math.round(amount));

const formatVariance = (variance: number) =>
  `${new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0,
  }).format(Math.round(variance))} Rp²`;

/**
 * MATERI PROBABILITAS & STATISTIKA:
 * Transformasi Box-Muller (Box-Muller Transform)
 * Digunakan untuk membangkitkan variabel acak berdistribusi Normal Baku Z ~ N(0, 1)
 * dari dua variabel acak berdistribusi Seragam Kontinu U1, U2 ~ Uniform(0, 1).
 */
function generateStandardNormal(): number {
  let u1 = 0;
  let u2 = 0;
  while (u1 === 0) u1 = Math.random();
  while (u2 === 0) u2 = Math.random();
  return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
}

/**
 * MATERI PROBABILITAS & STATISTIKA:
 * 1. Simulasi Monte Carlo (Monte Carlo Simulation) & Hukum Bilangan Besar (Law of Large Numbers):
 *    Melakukan N = 5.000 eksperimen acak untuk mengaproksimasi distribusi empiris total biaya bulanan.
 * 2. Transformasi Distribusi Normal Umum T ~ N(μ, σ²) dengan Truncation (T >= 0):
 *    Durasi kemacetan harian T_i = max(0, μ + σ * Z), karena waktu macet tidak mungkin negatif.
 * 3. Kombinasi Linear Variabel Acak (Linear Combination of Random Variables):
 *    Total konsumsi BBM harian L_i = (Jarak / Efisiensi) + (β_idle * T_i),
 *    dan total biaya bulanan X = Σ (L_i * Harga_BBM) untuk i = 1..22 hari kerja.
 */
function runRouteMonteCarlo(
  route: RouteItem,
  vehicle: VehicleItem,
): RouteSimulationStats {
  const baseFuelPerDay =
    route.roundTripDistanceKm / vehicle.efficiencyKmPerLiter;
  const monthlyCostSamples: number[] = [];

  for (let sim = 0; sim < SIMULATION_RUNS; sim++) {
    let monthlyTotalCost = 0;

    for (let day = 0; day < COMMUTE_DAYS; day++) {
      const z = generateStandardNormal();
      const simulatedTrafficMinutes = Math.max(
        0,
        route.avgTrafficMinutes + z * route.stdDevTrafficMinutes,
      );

      const dailyFuelLiters =
        baseFuelPerDay +
        simulatedTrafficMinutes * vehicle.idleFuelRateLiterPerMin;

      monthlyTotalCost += dailyFuelLiters * vehicle.fuelPricePerLiter;
    }

    monthlyCostSamples.push(monthlyTotalCost);
  }

  /**
   * MATERI PROBABILITAS & STATISTIKA:
   * - Nilai Harapan / Rata-Rata Sampel (Sample Mean / Expected Value, E[X] ≈ x̄):
   *   Mengukur pusat distribusi biaya perjalanan bulanan dari 5.000 realisasi simulasi.
   * - Varians Sampel (Sample Variance, s²) & Simpangan Baku (Standard Deviation, s):
   *   Mengukur tingkat penyebaran (dispersi/risiko fluktuasi) biaya akibat ketidakpastian macet.
   */
  const meanMonthlyCost = ss.mean(monthlyCostSamples);
  const varianceCost = ss.sampleVariance(monthlyCostSamples);
  const stdDevCost = ss.sampleStandardDeviation(monthlyCostSamples);

  /**
   * MATERI PROBABILITAS & STATISTIKA:
   * Koefisien Variasi (Coefficient of Variation, CV = s / x̄):
   * Ukuran dispersi relatif tanpa satuan untuk membandingkan kestabilan dua distribusi
   * yang memiliki nilai rata-rata (mean) berbeda, lalu dinormalisasi ke skala skor 0-100.
   */
  const coefficientOfVariation =
    meanMonthlyCost > 0 ? stdDevCost / meanMonthlyCost : 0;
  const stabilityScore = Math.max(
    10,
    Math.min(99, Math.round(100 - coefficientOfVariation * 400)),
  );

  return {
    meanMonthlyCost,
    varianceCost,
    stdDevCost,
    stabilityScore,
  };
}

export default function ComparisonSection() {
  const [vehiclesData] = api.commute.getVehicles.useSuspenseQuery();
  const [routesData] = api.commute.getRoutes.useSuspenseQuery();
  const { startLoading, stopLoading, finishWithToast } = useNavigationLoader();

  const activeVehicle = useMemo(
    () => vehiclesData.find((v) => v.isActive) ?? vehiclesData[0] ?? null,
    [vehiclesData],
  );

  const [routeAId, setRouteAId] = useState<string>("");
  const [routeBId, setRouteBId] = useState<string>("");

  // Inisialisasi default Rute A (rute aktif) dan Rute B (rute kedua yang tersedia)
  useEffect(() => {
    if (routesData.length === 0) return;

    const routeAExists = routesData.some((r) => r.id === routeAId);
    const routeBExists = routesData.some((r) => r.id === routeBId);

    if (!routeAExists) {
      const defaultA = routesData.find((r) => r.isActive) ?? routesData[0]!;
      setRouteAId(defaultA.id);

      if (!routeBExists || routeBId === defaultA.id) {
        const defaultB =
          routesData.find((r) => r.id !== defaultA.id) ?? defaultA;
        setRouteBId(defaultB.id);
      }
    } else if (!routeBExists && routesData.length > 1) {
      const fallbackB =
        routesData.find((r) => r.id !== routeAId) ?? routesData[0]!;
      setRouteBId(fallbackB.id);
    }
  }, [routesData, routeAId, routeBId]);

  const routeA = useMemo(
    () => routesData.find((r) => r.id === routeAId) ?? null,
    [routesData, routeAId],
  );

  const routeB = useMemo(
    () => routesData.find((r) => r.id === routeBId) ?? null,
    [routesData, routeBId],
  );

  // Handler pergantian Rute A dengan feedback loader & toast
  const handleSelectRouteA = (newRouteId: string | null) => {
    if (!newRouteId || newRouteId === routeAId) return;
    const chosen = routesData.find((r) => r.id === newRouteId);
    if (!chosen) return;

    startLoading();
    setTimeout(() => {
      setRouteAId(newRouteId);
      finishWithToast(`Rute A diubah ke "${chosen.name}".`);
      stopLoading();
    }, 250);
  };

  // Handler pergantian Rute B dengan feedback loader & toast
  const handleSelectRouteB = (newRouteId: string | null) => {
    if (!newRouteId || newRouteId === routeBId) return;
    const chosen = routesData.find((r) => r.id === newRouteId);
    if (!chosen) return;

    startLoading();
    setTimeout(() => {
      setRouteBId(newRouteId);
      finishWithToast(`Rute B diubah ke "${chosen.name}".`);
      stopLoading();
    }, 250);
  };

  const statsA = useMemo(() => {
    if (!routeA || !activeVehicle) return null;
    return runRouteMonteCarlo(routeA, activeVehicle);
  }, [routeA, activeVehicle]);

  const statsB = useMemo(() => {
    if (!routeB || !activeVehicle) return null;
    return runRouteMonteCarlo(routeB, activeVehicle);
  }, [routeB, activeVehicle]);

  // Empty state jika kendaraan atau rute belum mencukupi (< 2 rute)
  if (
    !activeVehicle ||
    routesData.length < 2 ||
    !routeA ||
    !routeB ||
    !statsA ||
    !statsB
  ) {
    return (
      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
          <h2 className="text-orange-2xl text-lg font-semibold tracking-tight">
            Perbandingan Statistik Rute A/B
          </h2>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-6 text-sm text-slate-500 shadow-xs">
          <Info className="text-orange-lg size-5 shrink-0" />
          <span>
            Simpan minimal <strong>1 kendaraan</strong> dan{" "}
            <strong>2 rute perjalanan</strong> untuk melihat perbandingan
            statistik Monte Carlo secara berdampingan.
          </span>
        </div>
      </section>
    );
  }

  /**
   * MATERI PROBABILITAS & STATISTIKA:
   * Analisis Komparatif Dua Populasi & Reduksi Varians (Variance Reduction Ratio):
   * Membandingkan selisih ekspektasi biaya (Δμ = |μ_A - μ_B|) serta persentase
   * penurunan varians ((σ_max² - σ_min²) / σ_max² * 100%) untuk menentukan rute optimal.
   */
  const isSameRoute = routeA.id === routeB.id;
  const isBCheaper = statsB.meanMonthlyCost < statsA.meanMonthlyCost;
  const recommendedLabel = isBCheaper ? "Rute B" : "Rute A";
  const winnerStats = isBCheaper ? statsB : statsA;
  const loserStats = isBCheaper ? statsA : statsB;

  const monthlySavings = Math.abs(
    loserStats.meanMonthlyCost - winnerStats.meanMonthlyCost,
  );
  const varianceDiffPercent =
    loserStats.varianceCost > 0
      ? Math.round(
          ((loserStats.varianceCost - winnerStats.varianceCost) /
            loserStats.varianceCost) *
            100,
        )
      : 0;

  return (
    <section className="space-y-4">
      <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
        <h2 className="text-orange-2xl text-lg font-semibold tracking-tight">
          Perbandingan Statistik Rute A/B
        </h2>
        <p className="text-xs text-slate-400">
          {activeVehicle.name} ({activeVehicle.fuelType}) · {COMMUTE_DAYS} hari
          perjalanan · {SIMULATION_RUNS.toLocaleString("id-ID")} simulasi per
          rute
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-0">
          {/* KOLOM RUTE A */}
          <div className="md:border-r md:border-slate-100 md:pr-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-orange-2xl text-base font-semibold">
                  Rute A:
                </span>
                <Select value={routeAId} onValueChange={handleSelectRouteA}>
                  <SelectTrigger className="text-orange-2xl h-9 min-w-48 cursor-pointer rounded-lg border-slate-200 bg-slate-50/70 text-sm font-semibold">
                    <SelectValue placeholder="Pilih Rute A">
                      {routeA.name}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {routesData.map((route) => (
                      <SelectItem
                        key={route.id}
                        value={route.id}
                        className="cursor-pointer"
                      >
                        {route.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {!isSameRoute && !isBCheaper && (
                <span className="bg-orange-sm text-orange-xl rounded-full px-3 py-1 text-xs font-medium">
                  Direkomendasikan
                </span>
              )}
            </div>

            <div className="mt-5 grid grid-cols-2 items-end gap-4">
              <div>
                <p className="text-[11px] font-medium tracking-wider text-slate-400 uppercase">
                  Estimasi Biaya Bulanan
                </p>
                <p className="text-orange-2xl mt-1.5 font-mono text-2xl font-bold tracking-tight">
                  {formatRupiah(statsA.meanMonthlyCost)}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-400">Varians Biaya</p>
                <p className="mt-1 font-mono text-xs font-medium text-slate-700">
                  {formatVariance(statsA.varianceCost)}
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center gap-4">
              <span className="shrink-0 text-xs text-slate-400">
                Skor stabilitas
              </span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    !isSameRoute && !isBCheaper
                      ? "bg-orange-lg"
                      : "bg-slate-300"
                  }`}
                  style={{ width: `${statsA.stabilityScore}%` }}
                />
              </div>
              <span className="text-orange-2xl shrink-0 font-mono text-xs font-semibold">
                {statsA.stabilityScore}/100
              </span>
            </div>
          </div>

          {/* KOLOM RUTE B */}
          <div className="md:pl-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-orange-2xl text-base font-semibold">
                  Rute B:
                </span>
                <Select value={routeBId} onValueChange={handleSelectRouteB}>
                  <SelectTrigger className="text-orange-2xl h-9 min-w-48 cursor-pointer rounded-lg border-slate-200 bg-slate-50/70 text-sm font-semibold">
                    <SelectValue placeholder="Pilih Rute B">
                      {routeB.name}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {routesData.map((route) => (
                      <SelectItem
                        key={route.id}
                        value={route.id}
                        className="cursor-pointer"
                      >
                        {route.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {!isSameRoute && isBCheaper && (
                <span className="bg-orange-sm text-orange-xl rounded-full px-3 py-1 text-xs font-medium">
                  Direkomendasikan
                </span>
              )}
            </div>

            <div className="mt-5 grid grid-cols-2 items-end gap-4">
              <div>
                <p className="text-[11px] font-medium tracking-wider text-slate-400 uppercase">
                  Estimasi Biaya Bulanan
                </p>
                <p className="text-orange-2xl mt-1.5 font-mono text-2xl font-bold tracking-tight">
                  {formatRupiah(statsB.meanMonthlyCost)}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-400">Varians biaya</p>
                <p className="mt-1 font-mono text-xs font-medium text-slate-700">
                  {formatVariance(statsB.varianceCost)}
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center gap-4">
              <span className="shrink-0 text-xs text-slate-400">
                Skor stabilitas
              </span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    !isSameRoute && isBCheaper ? "bg-orange-lg" : "bg-slate-300"
                  }`}
                  style={{ width: `${statsB.stabilityScore}%` }}
                />
              </div>
              <span className="text-orange-2xl shrink-0 font-mono text-xs font-semibold">
                {statsB.stabilityScore}/100
              </span>
            </div>
          </div>
        </div>

        {/* BANNER KESIMPULAN DINAMIS */}
        <div className="bg-orange-sm text-orange-xl mt-6 flex items-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold">
          <ArrowUpRight className="size-4 shrink-0" />
          {isSameRoute ? (
            <span>
              Anda memilih rute yang sama pada Rute A dan Rute B. Pilih dua rute
              berbeda untuk melihat perbandingan efisiensi.
            </span>
          ) : (
            <span>
              {recommendedLabel} hemat ~{formatRupiah(monthlySavings)}/bulan
              {varianceDiffPercent > 0
                ? ` dengan varians biaya ${varianceDiffPercent}% lebih rendah.`
                : varianceDiffPercent < 0
                  ? ` meskipun varians biaya ${Math.abs(varianceDiffPercent)}% lebih tinggi.`
                  : " dengan tingkat varians biaya yang setara."}
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
