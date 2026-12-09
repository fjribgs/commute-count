"use client";

import { useState } from "react";
import {
  Bike,
  Car,
  CheckCircle2,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import VehicleFormDialog from "@/app/_components/vehicles/vehicle-form";
import { DeleteDialog } from "@/components/delete-dialog";
import { useNavigationLoader } from "@/components/navigation-loader";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { api, type RouterOutputs } from "@/trpc/react";

type VehicleItem = RouterOutputs["commute"]["getVehicles"][number];

const formatRupiah = (amount: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);

export default function VehiclesSection() {
  const [vehiclesData] = api.commute.getVehicles.useSuspenseQuery();
  const utils = api.useUtils();
  const { startLoading, stopLoading, finishWithToast } = useNavigationLoader();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleItem | null>(
    null,
  );
  const [vehicleToDelete, setVehicleToDelete] = useState<VehicleItem | null>(
    null,
  );

  const setActiveMutation = api.commute.setActiveVehicle.useMutation({
    onMutate: () => {
      startLoading();
    },
    onSuccess: async (activated) => {
      await Promise.all([
        utils.commute.getVehicles.invalidate(),
        utils.commute.getActiveContext.invalidate(),
      ]);
      const message = `"${activated?.name}" sekarang menjadi kendaraan aktif.`;
      finishWithToast(message);
    },
    onError: (error) => {
      const message = error.message ?? "Gagal mengubah kendaraan aktif.";
      finishWithToast(message);
    },
    onSettled: () => {
      stopLoading();
    },
  });

  const deleteMutation = api.commute.deleteVehicle.useMutation({
    onMutate: () => {
      startLoading();
    },
    onSuccess: async (deleted) => {
      await utils.commute.getVehicles.invalidate();
      const message = `Kendaraan "${deleted?.name}" berhasil dihapus.`;
      finishWithToast(message);
      setVehicleToDelete(null);
    },
    onError: (error) => {
      const message = error.message ?? "Gagal menghapus kendaraan.";
      finishWithToast(message);
    },
    onSettled: () => {
      stopLoading();
    },
  });

  const handleOpenCreate = () => {
    setSelectedVehicle(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (vehicle: VehicleItem) => {
    setSelectedVehicle(vehicle);
    setIsFormOpen(true);
  };

  const handleConfirmDelete = () => {
    if (!vehicleToDelete) return;
    deleteMutation.mutate({ id: vehicleToDelete.id });
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 className="text-orange-2xl text-lg font-semibold tracking-tight">
            Kendaraan Saya
          </h2>
          <span className="text-xs text-slate-400">
            {vehiclesData.length} kendaraan tersimpan
          </span>
        </div>
        <Button
          onClick={handleOpenCreate}
          className="bg-orange-lg hover:bg-orange-lg/90 text-orange-2xl h-10 cursor-pointer rounded-lg px-4 font-semibold shadow-none"
        >
          <Plus className="mr-1.5 size-4 font-semibold" />
          Tambah Kendaraan
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {vehiclesData.map((vehicle) => (
          <div
            key={vehicle.id}
            onClick={() => {
              if (!vehicle.isActive && !setActiveMutation.isPending) {
                setActiveMutation.mutate({ id: vehicle.id });
              }
            }}
            className={`flex flex-col justify-between rounded-2xl border bg-white p-5 transition ${
              vehicle.isActive
                ? "border-orange-md shadow-[0_2px_10px_rgba(255,160,1,0.06)]"
                : "cursor-pointer border-slate-200/80 shadow-xs hover:border-orange-md/50"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-3.5">
                <div className="bg-orange-sm text-orange-lg flex size-11 shrink-0 items-center justify-center rounded-xl">
                  {vehicle.vehicleType === "CAR" ? (
                    <Car className="size-5" />
                  ) : (
                    <Bike className="size-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="text-orange-2xl truncate text-base font-semibold">
                    {vehicle.name}
                  </h3>
                  <p className="truncate text-xs text-slate-400">
                    {vehicle.subtitle ?? "Kendaraan pribadi"}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {vehicle.isActive && (
                  <span className="bg-orange-sm text-orange-xl rounded-full px-3 py-1 text-xs font-medium">
                    Aktif
                  </span>
                )}

                <DropdownMenu>
                  <DropdownMenuTrigger
                    type="button"
                    onClick={(e) => e.stopPropagation()}
                    className="cursor-pointer rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 focus:outline-none"
                    aria-label={`Opsi untuk ${vehicle.name}`}
                  >
                    <MoreHorizontal className="size-4" />
                  </DropdownMenuTrigger>

                  <DropdownMenuContent
                    align="end"
                    className="w-48 rounded-xl border-slate-200/80 bg-white p-1.5 shadow-md"
                  >
                    {!vehicle.isActive && (
                      <>
                        <DropdownMenuItem
                          onClick={() =>
                            setActiveMutation.mutate({ id: vehicle.id })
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
                      onClick={() => handleOpenEdit(vehicle)}
                      className="flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 focus:bg-slate-100"
                    >
                      <span>Edit Kendaraan</span>
                      <Pencil className="size-3.5 text-slate-500" />
                    </DropdownMenuItem>

                    <DropdownMenuItem
                      onClick={() => setVehicleToDelete(vehicle)}
                      disabled={deleteMutation.isPending}
                      className="mt-0.5 flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-red-600 focus:bg-red-50 focus:text-red-700"
                    >
                      <span>Hapus</span>
                      <Trash2 className="size-3.5 text-red-500" />
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>

            <hr className="my-4 border-slate-100" />

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-[11px] font-medium tracking-wider text-slate-400 uppercase">
                  Efisiensi
                </p>
                <p className="text-orange-2xl mt-1 font-mono text-base font-semibold">
                  {vehicle.efficiencyKmPerLiter} km/L
                </p>
              </div>

              <div>
                <p className="text-[11px] font-medium tracking-wider text-slate-400 uppercase">
                  Jenis BBM
                </p>
                <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                  <span className="text-orange-2xl text-sm font-medium">
                    {vehicle.fuelType}
                  </span>
                  <span className="font-mono text-xs text-slate-600">
                    {formatRupiah(vehicle.fuelPricePerLiter)}/L
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}

        <button
          type="button"
          onClick={handleOpenCreate}
          className="hover:border-orange-md hover:bg-orange-sm/20 flex min-h-43 cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/60 p-6 text-center transition"
        >
          <Plus className="mb-2 size-6 text-slate-400" />
          <span className="text-orange-2xl text-sm font-semibold">
            Tambah Kendaraan Baru
          </span>
          <span className="mt-1 text-xs text-slate-400">
            Bandingkan Kendaraan Lainnya.
          </span>
        </button>
      </div>

      {/* dialogs */}
      <VehicleFormDialog
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        initialData={selectedVehicle}
      />

      <DeleteDialog
        open={Boolean(vehicleToDelete)}
        onOpenChange={(open) => {
          if (!open) setVehicleToDelete(null);
        }}
        title="Hapus Kendaraan?"
        description={
          <>
            Apakah Anda yakin ingin menghapus{" "}
            <span className="font-semibold text-slate-700">
              {vehicleToDelete?.name}
            </span>
            ? Data skenario simulasi yang terhubung tetap tersimpan, namun
            referensi ke kendaraan ini akan dilepas.
          </>
        }
        onConfirm={handleConfirmDelete}
        isLoading={deleteMutation.isPending}
      />
    </section>
  );
}
