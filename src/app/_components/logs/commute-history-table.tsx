"use client";

import * as React from "react";
import { Download, Trash2 } from "lucide-react";
import { DeleteDialog } from "@/components/delete-dialog";
import { useNavigationLoader } from "@/components/navigation-loader";
import { Button } from "@/components/ui/button";
import { api } from "@/trpc/react";
import { formatDateLabelId, formatRupiahNumber } from "./data";
import type { DailyLogRecord } from "./types";

interface CommuteHistoryTableProps {
  logs: DailyLogRecord[];
  onExportCsv: () => void;
}

const BADGE_META: Record<
  string,
  { label: string; className: string }
> = {
  ON_TRACK: {
    label: "Sesuai Jalur",
    className: "bg-emerald-50 text-emerald-700",
  },
  TRAFFIC_SPIKE: {
    label: "Lonjakan Macet",
    className: "bg-orange-sm text-orange-xl",
  },
  BELOW_FORECAST: {
    label: "Di Bawah Prediksi",
    className: "bg-sky-50 text-sky-700",
  },
};

export default function CommuteHistoryTable({
  logs,
  onExportCsv,
}: CommuteHistoryTableProps) {
  const utils = api.useUtils();
  const { startLoading, stopLoading, finishWithToast } = useNavigationLoader();

  const [showAll, setShowAll] = React.useState(false);
  const [logToDelete, setLogToDelete] = React.useState<DailyLogRecord | null>(
    null,
  );

  const deleteMutation = api.logs.deleteLog.useMutation({
    onMutate: () => {
      startLoading();
    },
    onSuccess: async () => {
      await utils.logs.getDashboardData.invalidate();
      finishWithToast("Catatan perjalanan berhasil dihapus.");
      setLogToDelete(null);
    },
    onError: (error) => {
      finishWithToast(error.message || "Gagal menghapus catatan perjalanan.");
    },
    onSettled: () => {
      stopLoading();
    },
  });

  const displayedLogs = showAll ? logs : logs.slice(0, 5);

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
      <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-6 py-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-orange-2xl text-base font-semibold tracking-tight">
            Riwayat Perjalanan Harian
          </h2>
          <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-400">
            <span>
              {showAll ? "Semua entri" : "Entri terbaru"} ·{" "}
              {displayedLogs.length} dari {logs.length} perjalanan
            </span>
            {logs.length > 5 && (
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="text-orange-xl cursor-pointer font-medium hover:underline"
              >
                {showAll ? "Tampilkan 5 terbaru" : "Lihat semua"}
              </button>
            )}
          </div>
        </div>

        <Button
          variant="outline"
          disabled={logs.length === 0}
          onClick={onExportCsv}
          className="text-orange-2xl h-8.5 cursor-pointer gap-1.5 rounded-lg border-slate-200 bg-white px-3.5 text-xs font-medium shadow-none hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Download className="size-3.5 text-slate-500" />
          <span>Ekspor CSV</span>
        </Button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-100 text-xs font-medium text-slate-400">
              <th className="px-6 py-3.5 font-medium">Tanggal</th>
              <th className="px-6 py-3.5 font-medium">Rute &amp; Kendaraan</th>
              <th className="px-6 py-3.5 font-medium">Macet Aktual (mnt)</th>
              <th className="px-6 py-3.5 font-medium">Est. BBM (L)</th>
              <th className="px-6 py-3.5 font-medium">Biaya Aktual (Rp)</th>
              <th className="px-6 py-3.5 font-medium">Varians</th>
              <th className="w-12 px-6 py-3.5"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {displayedLogs.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-6 py-10 text-center text-xs text-slate-400"
                >
                  Belum ada catatan perjalanan pada bulan ini. Klik &quot;Catat
                  Perjalanan Hari Ini&quot; untuk menambahkan entri pertama.
                </td>
              </tr>
            ) : (
              displayedLogs.map((entry) => {
                const badge = BADGE_META[entry.statusBadge] ?? BADGE_META.ON_TRACK!;
                return (
                  <tr
                    key={entry.id}
                    className="transition hover:bg-slate-50/70"
                  >
                    <td className="px-6 py-4 text-xs font-medium whitespace-nowrap text-slate-600">
                      {formatDateLabelId(entry.commuteDate)}
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-orange-2xl text-xs font-medium">
                        {entry.route?.name ?? "Rute dihapus"}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        {entry.vehicle?.name ?? "Kendaraan dihapus"} ·{" "}
                        {entry.actualDistanceKm} km
                        {entry.notes ? ` · ${entry.notes}` : ""}
                      </div>
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-slate-700">
                      {entry.actualTrafficMinutes}
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-slate-700">
                      {entry.estimatedFuelUsedLiters.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-slate-700">
                      {formatRupiahNumber(entry.actualCostRp)}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => setLogToDelete(entry)}
                        aria-label="Hapus catatan perjalanan"
                        className="cursor-pointer rounded-md p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <DeleteDialog
        open={Boolean(logToDelete)}
        onOpenChange={(isOpen) => {
          if (!isOpen) setLogToDelete(null);
        }}
        title="Hapus Catatan Perjalanan?"
        description={
          <>
            Catatan pada tanggal{" "}
            <span className="font-semibold text-slate-700">
              {logToDelete ? formatDateLabelId(logToDelete.commuteDate) : ""}
            </span>{" "}
            akan dihapus permanen dan grafik kumulatif akan dihitung ulang.
          </>
        }
        onConfirm={() => {
          if (logToDelete) {
            deleteMutation.mutate({ id: logToDelete.id });
          }
        }}
        isLoading={deleteMutation.isPending}
      />
    </section>
  );
}
