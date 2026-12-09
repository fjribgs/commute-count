import { Suspense } from "react";
import { auth } from "@/server/better-auth";
import { headers } from "next/headers";
import { redirect } from 'next/navigation';
import PageBreadcrumb from "@/components/page-breadcrumb";
import { Skeleton } from "@/components/ui/skeleton";
import { api, HydrateClient } from "@/trpc/server";

import HeaderSection from "@/app/_components/overview/header-section";
import VehiclesSection from "@/app/_components/vehicles/vehicles-section";
import OverviewClient from "../_components/overview/overview-client";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  void api.commute.getVehicles.prefetch();

  return (
    <HydrateClient>
      <div className="space-y-4">
        <PageBreadcrumb
          items={[
            {
              title: "Ringkasan & Simulator",
              href: "/",
            }
          ]}
        />
        <HeaderSection />
        <Suspense
          fallback={
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <Skeleton className="h-44 rounded-2xl" />
              <Skeleton className="h-44 rounded-2xl" />
              <Skeleton className="h-44 rounded-2xl" />
            </div>
          }
        >
          <VehiclesSection />
        </Suspense>
        {/*
          OverviewClient adalah "client boundary" — semua state management
          ada di dalam sini, page.tsx tetap bersih sebagai Server Component.
        */}
        <OverviewClient />
      </div>
    </HydrateClient>
  );
}