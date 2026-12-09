"use client";

import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { UserRouteItem } from "./types";

interface BayesianBannerProps {
  daysLogged: number;
  actualMeanMins: number;
  actualStdMins: number;
  targetRoute: UserRouteItem | null;
  isRecalibrated: boolean;
  isRecalibrating: boolean;
  onRecalibrate: () => void;
}

export default function BayesianBanner({
  daysLogged,
  actualMeanMins,
  actualStdMins,
  targetRoute,
  isRecalibrated,
  isRecalibrating,
  onRecalibrate,
}: BayesianBannerProps) {
  const canRecalibrate = daysLogged >= 2 && Boolean(targetRoute);
  const priorStd = targetRoute?.stdDevTrafficMinutes ?? 15;
  const formattedStd = actualStdMins.toFixed(1);
  const formattedMean = actualMeanMins.toFixed(1);
  const isLower = actualStdMins < priorStd;

  return (
    <section
      aria-label="Pembaruan Bayesian Empiris"
      className="border-orange-md/80 bg-orange-sm/45 flex flex-col justify-between gap-4 rounded-2xl border px-6 py-4 sm:flex-row sm:items-center"
    >
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-orange-2xl text-sm font-semibold">
            Pembaruan Bayesian Empiris
          </h2>
          {targetRoute && (
            <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
              Acuan: {targetRoute.name}
            </span>
          )}
          {isRecalibrated && (
            <span className="bg-orange-sm text-orange-xl inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium">
              <CheckCircle2 className="size-3" />
              Model Terkalibrasi
            </span>
          )}
        </div>

        {daysLogged < 2 ? (
          <p className="text-xs text-slate-600">
            {daysLogged === 0
              ? "Belum ada catatan perjalanan bulan ini. Catat minimal 2 hari perjalanan untuk menghitung simpangan baku aktual dan mengkalibrasi ulang model."
              : `1 hari tercatat (macet ${formattedMean} mnt). Catat minimal 1 hari lagi untuk menghitung simpangan baku empiris dan melakukan kalibrasi.`}
          </p>
        ) : (
          <p className="text-xs text-slate-600">
            {daysLogged} hari tercatat bulan ini (rata-rata macet{" "}
            <span className="font-mono font-medium">{formattedMean} mnt</span>).
            Simpangan baku aktual (
            <span className="font-mono font-medium">σ = {formattedStd} mnt</span>
            ) {isLower ? "lebih rendah" : "lebih tinggi"} dari estimasi awal
            rute ({priorStd} mnt).
          </p>
        )}
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {isRecalibrated && (
          <Link
            href="/"
            className="text-orange-xl hover:bg-orange-sm inline-flex h-9 items-center gap-1.5 rounded-lg border border-orange-300 bg-white px-3.5 text-xs font-semibold transition"
          >
            <span>Simulasikan Ulang</span>
            <ArrowUpRight className="size-3.5" />
          </Link>
        )}

        <Button
          variant="outline"
          disabled={!canRecalibrate || isRecalibrating}
          onClick={onRecalibrate}
          className="text-orange-2xl h-9 cursor-pointer gap-1.5 rounded-lg border-slate-200 bg-white px-4 text-xs font-semibold shadow-none hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isRecalibrating ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <RefreshCw className="size-3.5 text-slate-500" />
          )}
          <span>
            {isRecalibrating ? "Mengkalibrasi..." : "Kalibrasi Ulang Model"}
          </span>
        </Button>
      </div>
    </section>
  );
}
