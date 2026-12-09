import { Suspense } from "react";
import LogsView from "@/app/_components/logs/logs-view";
import PageBreadcrumb from "@/components/page-breadcrumb";
import { Skeleton } from "@/components/ui/skeleton";
import { api, HydrateClient } from "@/trpc/server";

export const dynamic = "force-dynamic";

function LogsLoadingFallback() {
  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <Skeleton className="h-9 w-72 rounded-lg" />
        <Skeleton className="h-4 w-96 rounded-md" />
      </div>
      <Skeleton className="h-20 w-full rounded-2xl" />
      <Skeleton className="h-72 w-full rounded-2xl" />
      <Skeleton className="h-64 w-full rounded-2xl" />
    </div>
  );
}

export default async function LogPage() {
  void api.logs.getDashboardData.prefetch();

  return (
    <HydrateClient>
      <div className="space-y-4">
        <PageBreadcrumb
          items={[
            {
              title: "Ringkasan",
              href: "/",
            },
            {
              title: "Catatan Perjalanan",
              href: "/logs",
            },
          ]}
        />
        <Suspense fallback={<LogsLoadingFallback />}>
          <LogsView />
        </Suspense>
      </div>
    </HydrateClient>
  );
}
