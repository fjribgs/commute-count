"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { useBreadcrumb } from "@/hooks/use-breadcrumb";
import { api } from "@/trpc/react";

export function AppHeader() {
  const { breadcrumbs } = useBreadcrumb();
  const [mounted, setMounted] = useState(false);
  const { data, isLoading } = api.commute.getActiveContext.useQuery();

  useEffect(() => {
    setMounted(true);
  }, []);

  const vehicleName = data?.activeVehicle?.name ?? "Belum ada kendaraan";
  const routeName = data?.activeRoute?.name ?? "Belum ada rute";

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center border-b border-zinc-200 bg-white px-3 sm:px-4">
      <div className="flex w-full items-center justify-between gap-2">
        <div className="flex min-w-0 items-center justify-start">
          <SidebarTrigger className="shrink-0 cursor-pointer" />

          <div className="ml-2 min-w-0">
            {breadcrumbs.length > 0 && (
              <Breadcrumb>
                <BreadcrumbList className="flex-nowrap">
                  {breadcrumbs.map((item, index) => {
                    const isLast = index === breadcrumbs.length - 1;

                    return (
                      <div
                        key={`${item.title}-${index}`}
                        className={`items-center ${
                          isLast ? "flex min-w-0" : "hidden sm:flex"
                        }`}
                      >
                        <BreadcrumbItem className="min-w-0">
                          {isLast || !item.href ? (
                            <BreadcrumbPage className="truncate pt-0.5 font-medium">
                              {item.title}
                            </BreadcrumbPage>
                          ) : (
                            <BreadcrumbLink
                              render={<Link href={item.href} />}
                              className="pe-1 pb-0.5 whitespace-nowrap"
                            >
                              {item.title}
                            </BreadcrumbLink>
                          )}
                        </BreadcrumbItem>

                        {!isLast && <BreadcrumbSeparator />}
                      </div>
                    );
                  })}
                </BreadcrumbList>
              </Breadcrumb>
            )}
          </div>
        </div>

        <div className="flex h-9 shrink-0 items-center gap-2 sm:gap-4">
          <Link
            href="/vehicles"
            title="Kelola Kendaraan & Rute Aktif"
            className="bg-accent text-orange-2xl hover:border-orange-md hidden h-full items-center justify-center gap-2 rounded-full border border-gray-300 px-3 py-1.5 text-xs font-medium transition sm:flex md:px-5 md:text-sm"
          >
            {!mounted || isLoading ? (
              <span className="text-slate-400">Memuat profil aktif...</span>
            ) : (
              <>
                <span className="max-w-28 truncate md:max-w-36">{vehicleName}</span>
                <span className="hidden text-slate-400 md:inline">|</span>
                <span className="hidden max-w-44 truncate md:inline">{routeName}</span>
              </>
            )}
          </Link>

          <Button className="text-orange-2xl bg-orange-lg text-medium hover:bg-orange-lg/90 flex h-full cursor-pointer items-center justify-center gap-2 px-3 font-semibold sm:px-4">
            <Plus className="h-4 w-4 font-semibold" />
            <span className="hidden sm:inline">Simulasi Baru</span>
          </Button>
        </div>
      </div>
    </header>
  );
}
