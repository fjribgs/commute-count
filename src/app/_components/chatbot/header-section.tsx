"use client";

import { RotateCcw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@/trpc/react";
import { useNavigationLoader } from "@/components/navigation-loader";

export default function ChatbotHeaderSection() {
  const utils = api.useUtils();
  const { startLoading, stopLoading, finishWithToast } = useNavigationLoader();
  const [history] = api.chatbot.getHistory.useSuspenseQuery();

  const clearMutation = api.chatbot.clearHistory.useMutation({
    onSuccess: async () => {
      await utils.chatbot.getHistory.invalidate();
      stopLoading();
      finishWithToast("Riwayat percakapan berhasil dibersihkan.");
    },
  });

  return (
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-orange-2xl text-2xl font-bold tracking-tight">
            Asisten Statistik AI
          </h1>
          <span className="bg-orange-sm text-orange-xl border-orange-md inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium">
            <Sparkles className="text-orange-lg size-3" />
            Gemini
          </span>
        </div>
        <p className="mt-1 text-sm text-slate-500">
          Tanyakan arti grafik CDF, simulasi Monte Carlo, regresi BBM, atau
          evaluasi pengeluaran Anda.
        </p>
      </div>

      {history.length > 0 && (
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            startLoading();
            clearMutation.mutate();
          }}
          disabled={clearMutation.isPending}
          className="text-orange-2xl cursor-pointer rounded-lg border-slate-200 bg-white px-4 font-medium shadow-none hover:bg-slate-50"
        >
          <RotateCcw className="mr-1.5 size-4 text-slate-500" />
          Reset Obrolan
        </Button>
      )}
    </div>
  );
}
