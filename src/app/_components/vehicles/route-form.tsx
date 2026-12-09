"use client";

import { useEffect, useState } from "react";
import { Loader2, Route } from "lucide-react";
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
import { api, type RouterOutputs } from "@/trpc/react";

type RouteItem = RouterOutputs["commute"]["getRoutes"][number];

interface RouteFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData?: RouteItem | null;
}

const VARIABILITY_PRESETS = [
  { label: "Rendah (±5 mnt)", value: 5 },
  { label: "Sedang (±15 mnt)", value: 15 },
  { label: "Tinggi (±30 mnt)", value: 30 },
];

export default function RouteFormDialog({
  open,
  onOpenChange,
  initialData,
}: RouteFormDialogProps) {
  const isEditMode = Boolean(initialData);
  const utils = api.useUtils();
  const { startLoading, stopLoading, finishWithToast } = useNavigationLoader();

  const [name, setName] = useState("");
  const [roundTripDistanceKm, setRoundTripDistanceKm] = useState("24");
  const [avgTrafficMinutes, setAvgTrafficMinutes] = useState("25");
  const [stdDevTrafficMinutes, setStdDevTrafficMinutes] = useState("15");
  const [isActive, setIsActive] = useState(false);

  useEffect(() => {
    if (open) {
      if (initialData) {
        setName(initialData.name);
        setRoundTripDistanceKm(String(initialData.roundTripDistanceKm));
        setAvgTrafficMinutes(String(initialData.avgTrafficMinutes));
        setStdDevTrafficMinutes(String(initialData.stdDevTrafficMinutes));
        setIsActive(initialData.isActive);
      } else {
        setName("");
        setRoundTripDistanceKm("24");
        setAvgTrafficMinutes("25");
        setStdDevTrafficMinutes("15");
        setIsActive(false);
      }
    }
  }, [open, initialData]);

  const createMutation = api.commute.createRoute.useMutation({
    onMutate: () => {
      startLoading();
    },
    onSuccess: async (created) => {
      await utils.commute.getRoutes.invalidate();
      const message = `Rute "${created?.name ?? name}" berhasil ditambahkan.`;
      finishWithToast(message);
      onOpenChange(false);
    },
    onError: (error) => {
      const message = error.message || "Gagal menambahkan rute.";
      finishWithToast(message);
    },
    onSettled: () => {
      stopLoading();
    },
  });

  const updateMutation = api.commute.updateRoute.useMutation({
    onMutate: () => {
      startLoading();
    },
    onSuccess: async (updated) => {
      await utils.commute.getRoutes.invalidate();
      const message = `Perubahan pada rute "${updated?.name ?? name}" berhasil disimpan.`;
      finishWithToast(message);
      onOpenChange(false);
    },
    onError: (error) => {
      const message = error.message || "Gagal memperbarui rute.";
      finishWithToast(message);
    },
    onSettled: () => {
      stopLoading();
    },
  });

  const isPending = createMutation.isPending || updateMutation.isPending;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const payload = {
      name: name.trim(),
      roundTripDistanceKm: Number(roundTripDistanceKm),
      avgTrafficMinutes: Number(avgTrafficMinutes),
      stdDevTrafficMinutes: Number(stdDevTrafficMinutes),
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
      <DialogContent className="border-orange-md rounded-2xl border bg-white sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-orange-2xl text-xl font-semibold">
            {isEditMode ? "Edit Rute Perjalanan" : "Tambah Rute Baru"}
          </DialogTitle>
          <DialogDescription className="text-sm text-slate-500">
            Tentukan jarak pulang-pergi serta parameter distribusi kemacetan (μ
            dan σ) untuk simulasi Monte Carlo.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          {/* Nama Rute */}
          <div className="space-y-1.5">
            <Label
              htmlFor="route-name"
              className="text-sm font-medium text-slate-600"
            >
              Nama Rute <span className="text-red-500">*</span>
            </Label>
            <div className="relative">
              <Route className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
              <Input
                id="route-name"
                placeholder="Contoh: Cileunyi – Kampus UPI"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="rounded-lg border-slate-200 pl-9"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label
                htmlFor="route-distance"
                className="text-sm font-medium text-slate-600"
              >
                Jarak Pulang-Pergi (km) <span className="text-red-500">*</span>
              </Label>
              <Input
                id="route-distance"
                type="number"
                step="0.1"
                min={0.5}
                value={roundTripDistanceKm}
                onChange={(e) => setRoundTripDistanceKm(e.target.value)}
                required
                className="rounded-lg border-slate-200 font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="route-avg-traffic"
                className="text-sm font-medium text-slate-600"
              >
                Rata-Rata Macet μ (menit){" "}
                <span className="text-red-500">*</span>
              </Label>
              <Input
                id="route-avg-traffic"
                type="number"
                step="1"
                min={0}
                value={avgTrafficMinutes}
                onChange={(e) => setAvgTrafficMinutes(e.target.value)}
                required
                className="rounded-lg border-slate-200 font-mono"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label
                htmlFor="route-std-dev"
                className="text-sm font-medium text-slate-600"
              >
                Simpangan Baku Kemacetan σ (menit){" "}
                <span className="text-red-500">*</span>
              </Label>
              <span className="text-xs text-slate-400">
                Ketidakpastian lalu lintas
              </span>
            </div>

            <Input
              id="route-std-dev"
              type="number"
              step="0.5"
              min={0}
              value={stdDevTrafficMinutes}
              onChange={(e) => setStdDevTrafficMinutes(e.target.value)}
              required
              className="rounded-lg border-slate-200 font-mono"
            />

            <div className="grid grid-cols-3 gap-2 pt-1">
              {VARIABILITY_PRESETS.map((preset) => {
                const isSelected =
                  Number(stdDevTrafficMinutes) === preset.value;
                return (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() =>
                      setStdDevTrafficMinutes(String(preset.value))
                    }
                    className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                      isSelected
                        ? "border-orange-md bg-orange-sm text-orange-2xl"
                        : "border-slate-200 bg-slate-50/70 text-slate-500 hover:bg-slate-100"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-3 transition hover:bg-slate-100/70">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="accent-orange-lg size-4 rounded border-slate-300"
            />
            <span className="text-sm font-medium text-slate-700">
              Jadikan sebagai rute aktif utama untuk simulasi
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
              {isEditMode ? "Simpan Perubahan" : "Simpan Rute"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
