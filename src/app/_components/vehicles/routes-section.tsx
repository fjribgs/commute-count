"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import RouteFormDialog from "@/app/_components/vehicles/route-form";
import { useNavigationLoader } from "@/components/navigation-loader";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { api, type RouterOutputs } from "@/trpc/react";

type RouteItem = RouterOutputs["commute"]["getRoutes"][number];

export default function RoutesSection() {
  const [routesData] = api.commute.getRoutes.useSuspenseQuery();
  const utils = api.useUtils();
  const { startLoading, stopLoading, finishWithToast } = useNavigationLoader();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedRoute, setSelectedRoute] = useState<RouteItem | null>(null);
  const [routeToDelete, setRouteToDelete] = useState<RouteItem | null>(null);

  const setActiveMutation = api.commute.setActiveRoute.useMutation({
    onMutate: () => {
      startLoading();
    },
    onSuccess: async (activated) => {
      await Promise.all([
        utils.commute.getRoutes.invalidate(),
        utils.commute.getActiveContext.invalidate(),
      ]);
      finishWithToast(`Rute "${activated?.name}" sekarang menjadi rute aktif.`);
    },
    onError: (error) => {
      finishWithToast(error.message ?? "Gagal mengubah rute aktif.");
    },
    onSettled: () => {
      stopLoading();
    },
  });

  const deleteMutation = api.commute.deleteRoute.useMutation({
    onMutate: () => {
      startLoading();
    },
    onSuccess: async (deleted) => {
      await Promise.all([
        utils.commute.getRoutes.invalidate(),
        utils.commute.getActiveContext.invalidate()
      ]);
      finishWithToast(`Rute "${deleted?.name}" berhasil dihapus.`);
      setRouteToDelete(null);
    },
    onError: (error) => {
      finishWithToast(error.message ?? "Gagal menghapus rute.");
    },
    onSettled: () => {
      stopLoading();
    },
  });

  const handleOpenCreate = () => {
    setSelectedRoute(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (route: RouteItem) => {
    setSelectedRoute(route);
    setIsFormOpen(true);
  };

  const handleConfirmDelete = () => {
    if (!routeToDelete) return;
    deleteMutation.mutate({ id: routeToDelete.id });
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 className="text-orange-2xl text-lg font-semibold tracking-tight">
            Rute Perjalanan Tersimpan
          </h2>
          <span className="text-xs text-slate-400">
            {routesData.length} rute tersimpan
          </span>
        </div>

        <Button
          onClick={handleOpenCreate}
          variant="outline"
          className="text-orange-2xl h-10 cursor-pointer rounded-lg border-slate-200 bg-white px-4 font-medium shadow-none hover:bg-slate-50"
        >
          <Plus className="mr-1.5 size-4" />
          Tambah Rute
        </Button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-medium text-slate-400 md:text-sm">
                <th className="px-6 py-4 font-medium">Nama Rute</th>
                <th className="px-6 py-4 text-center font-medium">
                  Jarak Pulang-Pergi (PP)
                </th>
                <th className="px-6 py-4 text-center font-medium">
                  Rata-Rata Macet
                </th>
                <th className="px-6 py-4 text-center font-medium">
                  Simpangan Baku
                </th>
                <th className="px-6 py-4 text-center font-medium">Status</th>
                <th className="w-12 px-6 py-4"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {routesData.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-8 text-center text-sm text-slate-400"
                  >
                    Belum ada rute tersimpan. Klik &quot;Tambah Rute&quot; untuk
                    memulai.
                  </td>
                </tr>
              ) : (
                routesData.map((route) => {
                  return (
                    <tr
                      key={route.id}
                      className={`transition ${
                        route.isActive
                          ? "bg-orange-sm/60"
                          : "hover:bg-slate-50/70"
                      }`}
                    >
                      <td className="text-orange-2xl px-6 py-4 font-medium">
                        {route.name}
                      </td>
                      <td className="px-6 py-4 text-center font-mono text-sm text-slate-700">
                        {route.roundTripDistanceKm} km
                      </td>
                      <td className="px-6 py-4 text-center font-mono text-sm text-slate-700">
                        {route.avgTrafficMinutes} menit
                      </td>
                      <td className="px-6 py-4 text-center font-mono text-sm text-slate-700">
                        σ = {route.stdDevTrafficMinutes} menit
                      </td>
                      <td className="flex items-center justify-center px-6 py-4">
                        {route.isActive ? (
                          <span className="bg-orange-sm text-orange-xl border-orange-md inline-flex items-center rounded-full border px-3 py-1 text-sm font-medium">
                            Aktif
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-500">
                            Tersimpan
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            type="button"
                            className="cursor-pointer rounded-md p-1 text-slate-600 transition bg-transparent hover:bg-slate-200/50 hover:text-slate-800 focus:outline-none"
                            aria-label={`Opsi untuk ${route.name}`}
                          >
                            <MoreHorizontal className="size-4" />
                          </DropdownMenuTrigger>

                          <DropdownMenuContent
                            align="end"
                            className="w-48 rounded-xl border-slate-200/80 bg-white p-1.5 shadow-md"
                          >
                            {!route.isActive && (
                              <>
                                <DropdownMenuItem
                                  onClick={() =>
                                    setActiveMutation.mutate({ id: route.id })
                                  }
                                  disabled={setActiveMutation.isPending}
                                  className="focus:bg-orange-sm/60 focus:text-orange-2xl flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700"
                                >
                                  <span>Jadikan Aktif</span>
                                  <CheckCircle2 className="text-orange-lg size-4" />
                                </DropdownMenuItem>
                                <DropdownMenuSeparator className="my-1 bg-slate-100" />
                              </>
                            )}

                            <DropdownMenuItem
                              onClick={() => handleOpenEdit(route)}
                              className="flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 focus:bg-slate-100"
                            >
                              <span>Edit Rute</span>
                              <Pencil className="size-3.5 text-slate-500" />
                            </DropdownMenuItem>

                            <DropdownMenuItem
                              onClick={() => setRouteToDelete(route)}
                              disabled={deleteMutation.isPending}
                              className="mt-0.5 flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-red-600 focus:bg-red-50 focus:text-red-700"
                            >
                              <span>Hapus</span>
                              <Trash2 className="size-3.5 text-red-500" />
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Dialog Create & Edit Rute */}
      <RouteFormDialog
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        initialData={selectedRoute}
      />

      {/* Dialog Konfirmasi Hapus Rute */}
      <Dialog
        open={Boolean(routeToDelete)}
        onOpenChange={(open) => {
          if (!open) setRouteToDelete(null);
        }}
      >
        <DialogContent className="rounded-2xl border-slate-200/80 bg-white sm:max-w-md">
          <DialogHeader>
            <div className="mb-2 flex size-10 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <AlertTriangle className="size-5" />
            </div>
            <DialogTitle className="text-base font-semibold text-slate-900">
              Hapus Rute Perjalanan?
            </DialogTitle>
            <DialogDescription className="text-xs leading-relaxed text-slate-500">
              Apakah Anda yakin ingin menghapus rute{" "}
              <span className="font-semibold text-slate-700">
                {routeToDelete?.name}
              </span>
              ? Skenario simulasi yang pernah memakai rute ini tetap aman, namun
              referensi rutenya akan dilepas.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setRouteToDelete(null)}
              disabled={deleteMutation.isPending}
              className="cursor-pointer rounded-lg border-slate-200"
            >
              Batal
            </Button>
            <Button
              type="button"
              onClick={handleConfirmDelete}
              disabled={deleteMutation.isPending}
              className="cursor-pointer rounded-lg bg-red-600 font-semibold text-white shadow-none hover:bg-red-700"
            >
              {deleteMutation.isPending && (
                <Loader2 className="mr-2 size-4 animate-spin" />
              )}
              Ya, Hapus
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
