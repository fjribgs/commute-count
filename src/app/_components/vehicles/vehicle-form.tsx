"use client";

import { useEffect, useState } from "react";
import { Bike, Car, Loader2 } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { api, type RouterOutputs } from "@/trpc/react";

type VehicleItem = RouterOutputs["commute"]["getVehicles"][number];

interface VehicleFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData?: VehicleItem | null;
}

const FUEL_PRESETS: Record<string, number> = {
  Pertalite: 10000,
  Pertamax: 12100,
  "Pertamax Turbo": 13500,
  Solar: 6800,
  Dexlite: 13050,
};

export default function VehicleFormDialog({
  open,
  onOpenChange,
  initialData,
}: VehicleFormDialogProps) {
  const isEditMode = Boolean(initialData);
  const utils = api.useUtils();
  const { startLoading, stopLoading, finishWithToast } = useNavigationLoader();

  const [name, setName] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [vehicleType, setVehicleType] = useState<"MOTORCYCLE" | "CAR">(
    "MOTORCYCLE",
  );
  const [efficiency, setEfficiency] = useState("45");
  const [fuelType, setFuelType] = useState("Pertalite");
  const [fuelPrice, setFuelPrice] = useState("10000");
  const [idleRate, setIdleRate] = useState("0.015");
  const [isActive, setIsActive] = useState(false);

  useEffect(() => {
    if (open) {
      if (initialData) {
        setName(initialData.name);
        setSubtitle(initialData.subtitle ?? "");
        setVehicleType(
          (initialData.vehicleType as "MOTORCYCLE" | "CAR") ?? "MOTORCYCLE",
        );
        setEfficiency(String(initialData.efficiencyKmPerLiter));
        setFuelType(initialData.fuelType);
        setFuelPrice(String(initialData.fuelPricePerLiter));
        setIdleRate(String(initialData.idleFuelRateLiterPerMin));
        setIsActive(initialData.isActive);
      } else {
        setName("");
        setSubtitle("");
        setVehicleType("MOTORCYCLE");
        setEfficiency("45");
        setFuelType("Pertalite");
        setFuelPrice("10000");
        setIdleRate("0.015");
        setIsActive(false);
      }
    }
  }, [open, initialData]);

  const createMutation = api.commute.createVehicle.useMutation({
    onMutate: () => {
      startLoading();
    },
    onSuccess: async (created) => {
      await utils.commute.getVehicles.invalidate();
      const message = `Kendaraan "${created?.name ?? name}" berhasil ditambahkan.`;
      finishWithToast(message);
      onOpenChange(false);
    },
    onError: (error) => {
      const message = error.message || "Gagal menambahkan kendaraan.";
      finishWithToast(message);
    },
    onSettled: () => {
      stopLoading();
    },
  });

  const updateMutation = api.commute.updateVehicle.useMutation({
    onMutate: () => {
      startLoading();
    },
    onSuccess: async (updated) => {
      await utils.commute.getVehicles.invalidate();
      const message = `Perubahan pada "${updated?.name ?? name}" berhasil disimpan.`;
      finishWithToast(message);
      onOpenChange(false);
    },
    onError: (error) => {
      const message = error.message || "Gagal memperbarui kendaraan.";
      finishWithToast(message);
    },
    onSettled: () => {
      stopLoading();
    },
  });

  const isPending = createMutation.isPending || updateMutation.isPending;

  const handleVehicleTypeChange = (type: "MOTORCYCLE" | "CAR") => {
    setVehicleType(type);
    if (!isEditMode) {
      setEfficiency(type === "CAR" ? "14" : "45");
      setIdleRate(type === "CAR" ? "0.025" : "0.015");
    }
  };

  const handleFuelPresetChange = (selectedFuel: string) => {
    setFuelType(selectedFuel);
    if (FUEL_PRESETS[selectedFuel]) {
      setFuelPrice(String(FUEL_PRESETS[selectedFuel]));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const payload = {
      name: name.trim(),
      subtitle: subtitle.trim() || undefined,
      vehicleType,
      efficiencyKmPerLiter: Number(efficiency),
      fuelType,
      fuelPricePerLiter: Number(fuelPrice),
      idleFuelRateLiterPerMin: Number(idleRate),
      isActive,
    };

    if (isEditMode && initialData) {
      updateMutation.mutate({ id: initialData.id, ...payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-orange-md rounded-2xl border bg-white sm:max-w-xl p-6">
        <DialogHeader>
          <DialogTitle className="text-orange-2xl text-xl font-semibold">
            {isEditMode ? "Edit Kendaraan" : "Tambah Kendaraan Baru"}
          </DialogTitle>
          <DialogDescription className="text-sm text-slate-500">
            Atur spesifikasi konsumsi BBM dan koefisien kemacetan untuk simulasi
            Monte Carlo.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <Label className="text-sm font-medium text-slate-600">
              Jenis Kendaraan
            </Label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleVehicleTypeChange("MOTORCYCLE")}
                className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-medium transition ${
                  vehicleType === "MOTORCYCLE"
                    ? "border-orange-md bg-orange-sm text-orange-2xl"
                    : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                }`}
              >
                <Bike className="size-4" />
                Sepeda Motor
              </button>
              <button
                type="button"
                onClick={() => handleVehicleTypeChange("CAR")}
                className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-medium transition ${
                  vehicleType === "CAR"
                    ? "border-orange-md bg-orange-sm text-orange-2xl"
                    : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                }`}
              >
                <Car className="size-4" />
                Mobil
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label
                htmlFor="vehicle-name"
                className="text-sm font-medium text-slate-600"
              >
                Nama Kendaraan <span className="text-red-500">*</span>
              </Label>
              <Input
                id="vehicle-name"
                placeholder="Contoh: Honda Beat"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="rounded-lg border-slate-200"
              />
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="vehicle-subtitle"
                className="text-sm font-medium text-slate-600"
              >
                Label Penggunaan
              </Label>
              <Input
                id="vehicle-subtitle"
                placeholder="Contoh: Kendaraan harian"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="rounded-lg border-slate-200"
              />
            </div>
          </div>

          {/* Jenis BBM & Harga per Liter */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-sm font-medium text-slate-600">
                Jenis BBM <span className="text-red-500">*</span>
              </Label>
              <Select
                value={fuelType}
                onValueChange={() => handleFuelPresetChange}
              >
                <SelectTrigger className="w-full rounded-lg border-slate-200">
                  <SelectValue placeholder="Pilih BBM" />
                </SelectTrigger>
                <SelectContent>
                  {Object.keys(FUEL_PRESETS).map((fuel) => (
                    <SelectItem key={fuel} value={fuel}>
                      {fuel}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="fuel-price"
                className="text-sm font-medium text-slate-600"
              >
                Harga BBM (Rp/Liter) <span className="text-red-500">*</span>
              </Label>
              <Input
                id="fuel-price"
                type="number"
                min={1000}
                step={100}
                value={fuelPrice}
                onChange={(e) => setFuelPrice(e.target.value)}
                required
                className="rounded-lg border-slate-200 font-mono"
              />
            </div>
          </div>

          {/* Efisiensi & Koefisien Idle Macet */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label
                htmlFor="efficiency"
                className="text-sm font-medium text-slate-600"
              >
                Efisiensi Rata-Rata (km/L){" "}
                <span className="text-red-500">*</span>
              </Label>
              <Input
                id="efficiency"
                type="number"
                step="0.1"
                min={1}
                value={efficiency}
                onChange={(e) => setEfficiency(e.target.value)}
                required
                className="rounded-lg border-slate-200 font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="idle-rate"
                className="text-sm font-medium text-slate-600"
              >
                Konsumsi Idle Macet (L/menit)
              </Label>
              <Input
                id="idle-rate"
                type="number"
                step="0.001"
                min={0}
                value={idleRate}
                onChange={(e) => setIdleRate(e.target.value)}
                required
                className="rounded-lg border-slate-200 font-mono"
              />
            </div>
          </div>

          {/* Checkbox Jadikan Utama */}
          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-3 transition hover:bg-slate-100/70">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="accent-orange-lg size-4 rounded border-slate-300"
            />
            <span className="text-sm font-medium text-slate-700">
              Jadikan sebagai kendaraan aktif utama untuk simulasi
            </span>
          </label>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
              className="cursor-pointer rounded-lg border-slate-200"
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={isPending}
              className="bg-orange-lg hover:bg-orange-lg/90 text-orange-2xl cursor-pointer rounded-lg font-semibold shadow-none"
            >
              {isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
              {isEditMode ? "Simpan Perubahan" : "Simpan Kendaraan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
