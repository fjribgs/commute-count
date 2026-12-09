"use client";

import Link from "next/link";
import { BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@/trpc/react";
import CdfChartCard from "./cdf-chart-card";
import DescriptiveStatsCard from "./descriptive-stats-card";
import RegressionModelCard from "./regression-model-card";
import TornadoChartCard from "./tornado-chart-card";

interface StatisticalGridProps {
  scenarioId?: string;
}

export default function StatisticalGrid({ scenarioId }: StatisticalGridProps) {
  const [statsData] = api.statistical.getDeepAnalysis.useSuspenseQuery({
    scenarioId,
  });

  if (!statsData) {
    return (
      <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-16 text-center">
        <div className="bg-orange-sm text-orange-lg mb-3 flex size-12 items-center justify-center rounded-2xl">
          <BarChart3 className="size-6" />
        </div>
        <h3 className="text-orange-2xl text-base font-semibold">
          Belum Ada Skenario Simulasi Aktif
        </h3>
        <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-400 md:text-sm">
          Jalankan dan simpan skenario simulasi terlebih dahulu untuk melihat
          kurva CDF, analisis sensitivitas Tornado, dan model regresi BBM.
        </p>
        <Button className="bg-orange-lg hover:bg-orange-xl mt-5 rounded-lg text-white shadow-none">
          <Link href="/simulator">Buat Skenario Simulasi</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-6">
      {/* Row 1: CDF & Tornado Sensitivity Analysis */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <CdfChartCard data={statsData.cdf} />
        <TornadoChartCard data={statsData.tornado} />
      </div>

      {/* Row 2: Descriptive Stats & Multiple Linear Regression */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <DescriptiveStatsCard
            rows={statsData.descriptiveStats}
            scenarioName={statsData.scenarioName}
          />
        </div>
        <div className="lg:col-span-5">
          <RegressionModelCard data={statsData.regression} />
        </div>
      </div>
    </div>
  );
}
