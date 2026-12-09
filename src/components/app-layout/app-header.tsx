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
    <header className="sticky top-0 z-30 flex h-[7vh] items-center border-b border-zinc-200 bg-white px-4">
      <div className="flex w-full items-center justify-between">
        <div className="flex items-center justify-start">
          <SidebarTrigger className="cursor-pointer" />

          <div className="ml-2">
            {breadcrumbs.length > 0 && (
              <Breadcrumb>
                <BreadcrumbList>
                  {breadcrumbs.map((item, index) => {
                    const isLast = index === breadcrumbs.length - 1;

                    return (
                      <div
                        key={`${item.title}-${index}`}
                        className="flex items-center"
                      >
                        <BreadcrumbItem>
                          {isLast || !item.href ? (
                            <BreadcrumbPage className="pt-0.5 font-medium">
                              {item.title}
                            </BreadcrumbPage>
                          ) : (
                            <BreadcrumbLink
                              render={<Link href={item.href} />}
                              className="pe-1 pb-0.5"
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

        <div className="flex h-[5vh] items-center gap-6">
          <Link
            href="/vehicles"
            title="Kelola Kendaraan & Rute Aktif"
            className="bg-accent text-orange-2xl hover:border-orange-md flex h-full items-center justify-center gap-2 rounded-full border border-gray-300 px-5 py-2 text-xs font-medium transition md:text-sm"
          >
            {!mounted || isLoading ? (
              <span className="text-slate-400">Memuat profil aktif...</span>
            ) : (
              <>
                <span className="max-w-36 truncate">{vehicleName}</span>
                <span className="text-slate-400">|</span>
                <span className="max-w-44 truncate">{routeName}</span>
              </>
            )}
          </Link>

          <Button className="text-orange-2xl bg-orange-lg text-medium hover:bg-orange-lg/90 flex h-full cursor-pointer items-center justify-center gap-2 px-4 font-semibold">
            <Plus className="pb-0.5 font-semibold" />
            <span>Simulasi Baru</span>
          </Button>
        </div>
      </div>
    </header>
  );
}
