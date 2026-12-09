"use client";

import * as React from "react";
import { Bike, Car, Loader2, Route } from "lucide-react";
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
import { api } from "@/trpc/react";
import { calculateDailyFuelAndCost, formatRupiahNumber } from "./data";
import type { UserRouteItem, UserVehicleItem } from "./types";

interface LogCommuteModalProps {
  open: boolean;
  monthId: string;
  routes: UserRouteItem[];
  vehicles: UserVehicleItem[];
  onOpenChange: (open: boolean) => void;
}

function getDefaultDateForMonth(monthId: string): string {
  const now = new Date();
  const currentMonthId = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  if (monthId === currentMonthId) {
    return `${currentMonthId}-${String(now.getDate()).padStart(2, "0")}`;
  }
  return `${monthId}-01`;
}

export default function LogCommuteModal({
  open,
  monthId,
  routes,
  vehicles,
  onOpenChange,
}: LogCommuteModalProps) {
  const utils = api.useUtils();
  const { startLoading, stopLoading, finishWithToast } = useNavigationLoader();

  const defaultRoute = React.useMemo(
    () => routes.find((r) => r.isActive) ?? routes[0],
    [routes],
  );
  const defaultVehicle = React.useMemo(
    () => vehicles.find((v) => v.isActive) ?? vehicles[0],
    [vehicles],
  );

  const [commuteDate, setCommuteDate] = React.useState(() =>
    getDefaultDateForMonth(monthId),
  );
  const [routeId, setRouteId] = React.useState<string>("");
  const [vehicleId, setVehicleId] = React.useState<string>("");
  const [distanceKm, setDistanceKm] = React.useState("24");
  const [trafficMins, setTrafficMins] = React.useState("25");
  const [fuelLiters, setFuelLiters] = React.useState("0.91");
  const [actualCostRp, setActualCostRp] = React.useState("9100");
  const [manualCostOverride, setManualCostOverride] = React.useState(false);
  const [notes, setNotes] = React.useState("");

  const selectedRoute = React.useMemo(
    () => routes.find((r) => r.id === routeId) ?? defaultRoute,
    [routes, routeId, defaultRoute],
  );
  const selectedVehicle = React.useMemo(
    () => vehicles.find((v) => v.id === vehicleId) ?? defaultVehicle,
    [vehicles, vehicleId, defaultVehicle],
  );

  // Reset form saat modal dibuka
  React.useEffect(() => {
    if (!open) return;

    const initialRoute = routes.find((r) => r.isActive) ?? routes[0];
    const initialVehicle = vehicles.find((v) => v.isActive) ?? vehicles[0];

    setCommuteDate(getDefaultDateForMonth(monthId));
    setRouteId(initialRoute?.id ?? "");
    setVehicleId(initialVehicle?.id ?? "");
    setDistanceKm(String(initialRoute?.roundTripDistanceKm ?? 24));
    setTrafficMins(String(initialRoute?.avgTrafficMinutes ?? 20));
    setManualCostOverride(false);
    setNotes("");
  }, [open, monthId, routes, vehicles]);

  // Hitung ulang estimasi BBM dan biaya otomatis dari spek kendaraan + jarak + macet
  React.useEffect(() => {
    if (!open || manualCostOverride || !selectedVehicle) return;

    const parsedDistance = Number(distanceKm);
    const parsedTraffic = Number(trafficMins);
    if (
      Number.isNaN(parsedDistance) ||
      parsedDistance <= 0 ||
      Number.isNaN(parsedTraffic) ||
      parsedTraffic < 0
    ) {
      return;
    }

    const { fuelLiters: estFuel, costRp } = calculateDailyFuelAndCost({
      distanceKm: parsedDistance,
      trafficMinutes: parsedTraffic,
      vehicle: selectedVehicle,
    });

    setFuelLiters(String(estFuel));
    setActualCostRp(String(costRp));
  }, [
    open,
    distanceKm,
    trafficMins,
    selectedVehicle,
    manualCostOverride,
  ]);

  const createMutation = api.logs.createLog.useMutation({
    onMutate: () => {
      startLoading();
    },
    onSuccess: async () => {
      await utils.logs.getDashboardData.invalidate();
      finishWithToast("Catatan perjalanan harian berhasil disimpan.");
      onOpenChange(false);
    },
    onError: (error) => {
      finishWithToast(error.message || "Gagal menyimpan catatan perjalanan.");
    },
    onSettled: () => {
      stopLoading();
    },
  });

  const handleRouteChange = (nextRouteId: string | null) => {
    if (!nextRouteId) return;
    setRouteId(nextRouteId);
    const nextRoute = routes.find((r) => r.id === nextRouteId);
    if (nextRoute) {
      setDistanceKm(String(nextRoute.roundTripDistanceKm));
      setTrafficMins(String(nextRoute.avgTrafficMinutes));
      setManualCostOverride(false);
    }
  };

  const handleVehicleChange = (nextVehicleId: string | null) => {
    if (!nextVehicleId) return;
    setVehicleId(nextVehicleId);
    setManualCostOverride(false);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedRoute || !selectedVehicle) return;

    createMutation.mutate({
      commuteDate,
      routeId: selectedRoute.id,
      vehicleId: selectedVehicle.id,
      actualDistanceKm: Number(distanceKm),
      actualTrafficMinutes: Number(trafficMins),
      estimatedFuelUsedLiters: Number(fuelLiters),
      actualCostRp: Number(actualCostRp),
      notes: notes.trim() || undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-orange-md rounded-2xl border bg-white sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-orange-2xl text-xl font-semibold">
            Catat Perjalanan Hari Ini
          </DialogTitle>
          <DialogDescription className="text-sm text-slate-500">
            Pilih rute dan kendaraan tersimpan Anda untuk menghitung konsumsi
            BBM serta memperbarui statistik empiris.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label
                htmlFor="log-date"
                className="text-sm font-medium text-slate-600"
              >
                Tanggal Perjalanan <span className="text-red-500">*</span>
              </Label>
              <Input
                id="log-date"
                type="date"
                value={commuteDate}
                onChange={(e) => setCommuteDate(e.target.value)}
                required
                className="h-9 rounded-lg border-slate-200"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-sm font-medium text-slate-600">
                Rute Perjalanan <span className="text-red-500">*</span>
              </Label>
              <Select
                value={selectedRoute?.id ?? ""}
                onValueChange={handleRouteChange}
              >
                <SelectTrigger className="h-9 w-full cursor-pointer rounded-lg border-slate-200">
                  <div className="flex items-center gap-2 truncate">
                    <Route className="size-3.5 shrink-0 text-slate-400" />
                    <SelectValue placeholder="Pilih rute">
                      {selectedRoute
                        ? `${selectedRoute.name} (${selectedRoute.roundTripDistanceKm} km)`
                        : "Pilih rute"}
                    </SelectValue>
                  </div>
                </SelectTrigger>
                <SelectContent>
                  {routes.map((route) => (
                    <SelectItem
                      key={route.id}
                      value={route.id}
                      className="cursor-pointer"
                    >
                      {route.name} ({route.roundTripDistanceKm} km)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-sm font-medium text-slate-600">
              Kendaraan Digunakan <span className="text-red-500">*</span>
            </Label>
            <Select
              value={selectedVehicle?.id ?? ""}
              onValueChange={handleVehicleChange}
            >
              <SelectTrigger className="h-9 w-full cursor-pointer rounded-lg border-slate-200">
                <div className="flex items-center gap-2 truncate">
                  {selectedVehicle?.vehicleType === "CAR" ? (
                    <Car className="size-3.5 shrink-0 text-slate-400" />
                  ) : (
                    <Bike className="size-3.5 shrink-0 text-slate-400" />
                  )}
                  <SelectValue placeholder="Pilih kendaraan">
                    {selectedVehicle
                      ? `${selectedVehicle.name} · ${selectedVehicle.fuelType} (Rp ${formatRupiahNumber(selectedVehicle.fuelPricePerLiter)}/L)`
                      : "Pilih kendaraan"}
                  </SelectValue>
                </div>
              </SelectTrigger>
              <SelectContent>
                {vehicles.map((vehicle) => (
                  <SelectItem
                    key={vehicle.id}
                    value={vehicle.id}
                    className="cursor-pointer"
                  >
                    {vehicle.name} · {vehicle.fuelType} (Rp{" "}
                    {formatRupiahNumber(vehicle.fuelPricePerLiter)}/L)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label
                htmlFor="log-distance"
                className="text-sm font-medium text-slate-600"
              >
                Jarak Aktual (km) <span className="text-red-500">*</span>
              </Label>
              <Input
                id="log-distance"
                type="number"
                step="0.1"
                min={0.5}
                value={distanceKm}
                onChange={(e) => {
                  setDistanceKm(e.target.value);
                  setManualCostOverride(false);
                }}
                required
                className="h-9 rounded-lg border-slate-200 font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="log-traffic"
                className="text-sm font-medium text-slate-600"
              >
                Macet Aktual (menit) <span className="text-red-500">*</span>
              </Label>
              <Input
                id="log-traffic"
                type="number"
                step="1"
                min={0}
                value={trafficMins}
                onChange={(e) => {
                  setTrafficMins(e.target.value);
                  setManualCostOverride(false);
                }}
                required
                className="h-9 rounded-lg border-slate-200 font-mono"
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">
                Estimasi Otomatis dari Spek Kendaraan
              </span>
              {manualCostOverride && (
                <button
                  type="button"
                  onClick={() => setManualCostOverride(false)}
                  className="text-orange-xl cursor-pointer text-xs font-medium hover:underline"
                >
                  Reset ke otomatis
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label
                  htmlFor="log-fuel"
                  className="text-xs font-medium text-slate-600"
                >
                  Est. BBM Terpakai (L)
                </Label>
                <Input
                  id="log-fuel"
                  type="number"
                  step="0.01"
                  min={0.05}
                  value={fuelLiters}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setFuelLiters(nextVal);
                    setManualCostOverride(true);
                    const numeric = Number(nextVal);
                    if (!Number.isNaN(numeric) && numeric > 0 && selectedVehicle) {
                      setActualCostRp(
                        String(Math.round(numeric * selectedVehicle.fuelPricePerLiter)),
                      );
                    }
                  }}
                  required
                  className="h-9 rounded-lg border-slate-200 bg-white font-mono"
                />
              </div>

              <div className="space-y-1">
                <Label
                  htmlFor="log-cost"
                  className="text-xs font-medium text-slate-600"
                >
                  Biaya Aktual (Rp)
                </Label>
                <Input
                  id="log-cost"
                  type="number"
                  step={100}
                  min={500}
                  value={actualCostRp}
                  onChange={(e) => {
                    setActualCostRp(e.target.value);
                    setManualCostOverride(true);
                  }}
                  required
                  className="h-9 rounded-lg border-slate-200 bg-white font-mono"
                />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="log-notes"
              className="text-sm font-medium text-slate-600"
            >
              Catatan (opsional)
            </Label>
            <Input
              id="log-notes"
              placeholder="Contoh: Hujan deras di persimpangan Cibiru"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={255}
              className="h-9 rounded-lg border-slate-200"
            />
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={createMutation.isPending}
              className="cursor-pointer rounded-lg border-slate-200"
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={createMutation.isPending || !selectedRoute || !selectedVehicle}
              className="bg-orange-lg hover:bg-orange-lg/90 text-orange-2xl cursor-pointer rounded-lg font-semibold shadow-none"
            >
              {createMutation.isPending && (
                <Loader2 className="mr-2 size-4 animate-spin" />
              )}
              Simpan Catatan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
