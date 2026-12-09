import { Suspense } from "react";
import HeaderSection from "@/app/_components/statistical/header-section";
import StatisticalGrid from "@/app/_components/statistical/statistical-grid";
import PageBreadcrumb from "@/components/page-breadcrumb";
import { api, HydrateClient } from "@/trpc/server";

export const dynamic = "force-dynamic";

export default async function StatisticalPage() {
  void api.statistical.getDeepAnalysis.prefetch();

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

      <Suspense
        fallback={
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="h-96 animate-pulse rounded-2xl border border-slate-200/80 bg-white" />
            <div className="h-96 animate-pulse rounded-2xl border border-slate-200/80 bg-white" />
          </div>
        }
      >
        <StatisticalGrid />
      </Suspense>
    </HydrateClient>
  );
}
