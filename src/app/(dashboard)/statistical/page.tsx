import CdfChartCard from "@/app/_components/statistical/cdf-chart-card";
import DescriptiveStatsCard from "@/app/_components/statistical/descriptive-stats-card";
import HeaderSection from "@/app/_components/statistical/header-section";
import { MOCK_SCENARIO_ROW } from "@/app/_components/statistical/mock-data";
import RegressionModelCard from "@/app/_components/statistical/regression-model-card";
import TornadoChartCard from "@/app/_components/statistical/tornado-chart-card";
import { buildStatisticalDashboard } from "@/app/_components/statistical/transform-scenario";
import PageBreadcrumb from "@/components/page-breadcrumb";
import { HydrateClient } from "@/trpc/server";

export default function StatisticalPage() {
  // Tahap 1 (Statis berbasis schema DB):
  const statsData = buildStatisticalDashboard(MOCK_SCENARIO_ROW);

  // Tahap 2 (Dinamis tRPC nantinya):
  // const scenarioRow = await api.statistical.getActiveScenario();
  // const statsData = buildStatisticalDashboard(scenarioRow);

  return (
    <HydrateClient>
      <PageBreadcrumb
        items={[
          {
            title: "Statistik Mendalam",
            href: "/statistical",
          },
        ]}
      />
      <HeaderSection />

      <div className="mt-6 space-y-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <CdfChartCard data={statsData.cdf} />
          <TornadoChartCard data={statsData.tornado} />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <DescriptiveStatsCard rows={statsData.descriptiveStats} />
          </div>
          <div className="lg:col-span-5">
            <RegressionModelCard data={statsData.regression} />
          </div>
        </div>
      </div>
    </HydrateClient>
  );
}
