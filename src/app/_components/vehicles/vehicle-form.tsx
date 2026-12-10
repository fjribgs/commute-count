"use client";

import { useEffect, useMemo, useState } from "react";
import { Bike, Car, Loader2, Sparkles } from "lucide-react";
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

interface VehiclePreset {
  id: string;
  name: string;
  vehicleType: "MOTORCYCLE" | "CAR";
  efficiencyKmPerLiter: number;
  idleFuelRateLiterPerMin: number;
  recommendedFuel: keyof typeof FUEL_PRESETS;
}

const FUEL_PRESETS: Record<string, number> = {
  Pertalite: 10000,
  Pertamax: 12100,
  "Pertamax Turbo": 13500,
  Solar: 6800,
  Dexlite: 13050,
};

const VEHICLE_PRESETS: VehiclePreset[] = [
  // motorcycles
  {
    id: "beat-scoopy",
    name: "Honda Beat / Scoopy 110cc",
    vehicleType: "MOTORCYCLE",
    efficiencyKmPerLiter: 55,
    idleFuelRateLiterPerMin: 0.012,
    recommendedFuel: "Pertalite",
  },
  {
    id: "vario-125-160",
    name: "Honda Vario 125 / 160",
    vehicleType: "MOTORCYCLE",
    efficiencyKmPerLiter: 46,
    idleFuelRateLiterPerMin: 0.015,
    recommendedFuel: "Pertamax",
  },
  {
    id: "pcx-adv-160",
    name: "Honda PCX 160 / ADV 160",
    vehicleType: "MOTORCYCLE",
    efficiencyKmPerLiter: 43,
    idleFuelRateLiterPerMin: 0.016,
    recommendedFuel: "Pertamax",
  },
  {
    id: "nmax-aerox-155",
    name: "Yamaha NMAX 155 / Aerox 155",
    vehicleType: "MOTORCYCLE",
    efficiencyKmPerLiter: 40,
    idleFuelRateLiterPerMin: 0.017,
    recommendedFuel: "Pertamax",
  },
  {
    id: "mio-gear-125",
    name: "Yamaha Mio M3 / Gear 125",
    vehicleType: "MOTORCYCLE",
    efficiencyKmPerLiter: 48,
    idleFuelRateLiterPerMin: 0.014,
    recommendedFuel: "Pertalite",
  },
  {
    id: "supra-revo-125",
    name: "Honda Supra X 125 / Revo",
    vehicleType: "MOTORCYCLE",
    efficiencyKmPerLiter: 57,
    idleFuelRateLiterPerMin: 0.011,
    recommendedFuel: "Pertalite",
  },
  {
    id: "vixion-cb150r",
    name: "Yamaha Vixion / Honda CB150R",
    vehicleType: "MOTORCYCLE",
    efficiencyKmPerLiter: 41,
    idleFuelRateLiterPerMin: 0.016,
    recommendedFuel: "Pertamax",
  },
  // cars
  {
    id: "avanza-xenia",
    name: "Toyota Avanza / Daihatsu Xenia",
    vehicleType: "CAR",
    efficiencyKmPerLiter: 13.5,
    idleFuelRateLiterPerMin: 0.025,
    recommendedFuel: "Pertalite",
  },
  {
    id: "brio-agya",
    name: "Honda Brio / Toyota Agya (LCGC)",
    vehicleType: "CAR",
    efficiencyKmPerLiter: 17.5,
    idleFuelRateLiterPerMin: 0.02,
    recommendedFuel: "Pertalite",
  },
  {
    id: "innova-reborn-zenix",
    name: "Toyota Innova Reborn / Zenix",
    vehicleType: "CAR",
    efficiencyKmPerLiter: 11.5,
    idleFuelRateLiterPerMin: 0.032,
    recommendedFuel: "Pertamax",
  },
];

export default function VehicleFormDialog({
  open,
  onOpenChange,
  initialData,
}: VehicleFormDialogProps) {
  const isEditMode = Boolean(initialData);
  const utils = api.useUtils();
  const { startLoading, stopLoading, finishWithToast } = useNavigationLoader();

  const [selectedPresetId, setSelectedPresetId] = useState<string>("");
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

  const filteredPresets = useMemo(
    () => VEHICLE_PRESETS.filter((p) => p.vehicleType === vehicleType),
    [vehicleType],
  );

  const activePreset = useMemo(
    () => VEHICLE_PRESETS.find((p) => p.id === selectedPresetId) ?? null,
    [selectedPresetId],
  );

  useEffect(() => {
    if (open) {
      setSelectedPresetId("");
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
      await Promise.all([
        utils.commute.getVehicles.invalidate(),
        utils.commute.getActiveContext.invalidate(),
      ]);
      finishWithToast(
        `Kendaraan "${created?.name ?? name}" berhasil ditambahkan.`,
      );
      onOpenChange(false);
    },
    onError: (error) => {
      finishWithToast(error.message || "Gagal menambahkan kendaraan.");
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
      await Promise.all([
        utils.commute.getVehicles.invalidate(),
        utils.commute.getActiveContext.invalidate(),
      ]);
      finishWithToast(
        `Perubahan pada "${updated?.name ?? name}" berhasil disimpan.`,
      );
      onOpenChange(false);
    },
    onError: (error) => {
      finishWithToast(error.message || "Gagal memperbarui kendaraan.");
    },
    onSettled: () => {
      stopLoading();
    },
  });

  const isPending = createMutation.isPending || updateMutation.isPending;

  const handleVehicleTypeChange = (type: "MOTORCYCLE" | "CAR") => {
    setVehicleType(type);
    setSelectedPresetId("");
    if (!isEditMode) {
      setEfficiency(type === "CAR" ? "14" : "45");
      setIdleRate(type === "CAR" ? "0.025" : "0.015");
    }
  };

  const handleVehiclePresetSelect = (presetId: string | null) => {
    if (!presetId) return;
    const preset = VEHICLE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;

    setSelectedPresetId(preset.id);
    setName(preset.name);
    setEfficiency(String(preset.efficiencyKmPerLiter));
    setIdleRate(String(preset.idleFuelRateLiterPerMin));
    setFuelType(preset.recommendedFuel);

    const presetFuelPrice = FUEL_PRESETS[preset.recommendedFuel];
    if (presetFuelPrice !== undefined) {
      setFuelPrice(String(presetFuelPrice));
    }
  };

  const handleFuelPresetChange = (selectedFuel: string | null) => {
    if (!selectedFuel) return;
    setFuelType(selectedFuel);
    const price = FUEL_PRESETS[selectedFuel];
    if (price !== undefined) {
      setFuelPrice(String(price));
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
      <DialogContent className="border-orange-md rounded-2xl border bg-white p-6 sm:max-w-xl">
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
          {/* Jenis Kendaraan */}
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

          {/* Preset Kendaraan Populer */}
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5 text-sm font-medium text-slate-600">
              <Sparkles className="text-orange-lg size-3.5" />
              Preset Kendaraan Populer (Opsional)
            </Label>
            <Select
              value={selectedPresetId}
              onValueChange={handleVehiclePresetSelect}
            >
              <SelectTrigger className="w-full cursor-pointer rounded-lg border-slate-200 bg-slate-50/70">
                <SelectValue placeholder="Pilih template spesifikasi kendaraan...">
                  {activePreset
                    ? `${activePreset.name} (${activePreset.efficiencyKmPerLiter} km/L)`
                    : "Pilih template spesifikasi kendaraan..."}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {filteredPresets.map((preset) => (
                  <SelectItem
                    key={preset.id}
                    value={preset.id}
                    className="cursor-pointer"
                  >
                    {preset.name} — {preset.efficiencyKmPerLiter} km/L · Idle{" "}
                    {preset.idleFuelRateLiterPerMin} L/mnt
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Nama & Label Penggunaan */}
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
              <Select value={fuelType} onValueChange={handleFuelPresetChange}>
                <SelectTrigger className="w-full cursor-pointer rounded-lg border-slate-200">
                  <SelectValue placeholder="Pilih BBM">{fuelType}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(FUEL_PRESETS).map(([fuel, price]) => (
                    <SelectItem
                      key={fuel}
                      value={fuel}
                      className="cursor-pointer"
                    >
                      {fuel} (Rp {price.toLocaleString("id-ID")}/L)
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
