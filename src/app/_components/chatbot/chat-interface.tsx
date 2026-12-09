"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  Bot,
  HelpCircle,
  Loader2,
  Sparkles,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@/trpc/react";
import MarkdownMessage from "./markdown-message";

const SUGGESTED_PROMPTS = [
  {
    title: "Pahami Kurva CDF & P75",
    question:
      "Apa maksud dari persentil P75 dan P95 pada grafik CDF saya, dan bagaimana kaitannya dengan budget bulanan saya?",
  },
  {
    title: "Faktor Terbesar (Tornado)",
    question:
      "Berdasarkan diagram Tornado saya, faktor apa yang paling membuat biaya BBM membengkak dan bagaimana cara mengatasinya?",
  },
  {
    title: "Arti Rumus Regresi BBM",
    question:
      "Jelaskan dengan bahasa sederhana arti koefisien β₁, β₂, dan nilai R² pada model regresi linear BBM saya.",
  },
  {
    title: "Evaluasi Catatan Harian",
    question:
      "Bandingkan catatan perjalanan harian terakhir saya dengan estimasi simulasi bulanan. Apakah pengeluaran saya masih aman?",
  },
];

export default function ChatInterface() {
  const [input, setInput] = useState("");
  const [optimisticUserMsg, setOptimisticUserMsg] = useState<string | null>(
    null,
  );
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const utils = api.useUtils();
  const [messages] = api.chatbot.getHistory.useSuspenseQuery();
  const [activeStats] = api.statistical.getDeepAnalysis.useSuspenseQuery();

  const sendMutation = api.chatbot.sendMessage.useMutation({
    onMutate: (vars) => {
      setOptimisticUserMsg(vars.message);
      setInput("");
    },
    onSuccess: async () => {
      await utils.chatbot.getHistory.invalidate();
    },
    onSettled: () => {
      setOptimisticUserMsg(null);
    },
  });

  const handleSend = (textToSend?: string) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed || sendMutation.isPending) return;
    sendMutation.mutate({ message: trimmed });
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, optimisticUserMsg, sendMutation.isPending]);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="flex min-h-[79vh] flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs lg:col-span-8">
        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {messages.length === 0 && !optimisticUserMsg ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="bg-orange-sm text-orange-lg border-orange-md mb-4 flex size-12 items-center justify-center rounded-2xl border">
                <Bot className="size-6" />
              </div>
              <h2 className="text-orange-2xl text-base font-semibold">
                Halo! Ada angka atau grafik yang membingungkan?
              </h2>
              <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-400 md:text-sm">
                Saya sudah terhubung dengan data kendaraan, rute, simulasi Monte
                Carlo, dan catatan perjalanan harian Anda. Pilih topik di bawah
                atau ketik pertanyaan Anda.
              </p>

              <div className="mt-6 grid w-full max-w-xl grid-cols-1 gap-2.5 text-left sm:grid-cols-2">
                {SUGGESTED_PROMPTS.map((item) => (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => handleSend(item.question)}
                    className="group hover:border-orange-md hover:bg-orange-sm/40 cursor-pointer rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5 transition"
                  >
                    <div className="text-orange-2xl group-hover:text-orange-xl flex items-center gap-1.5 text-sm font-semibold">
                      <HelpCircle className="text-orange-lg size-3.5 shrink-0" />
                      <span>{item.title}</span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-left text-xs leading-relaxed text-slate-500">
                      {item.question}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {messages.map((msg) => {
                const isUser = msg.role === "user";
                return (
                  <div
                    key={msg.id}
                    className={`flex items-start gap-3 ${
                      isUser ? "flex-row-reverse" : "flex-row"
                    }`}
                  >
                    <div
                      className={`flex size-8 shrink-0 items-center justify-center rounded-xl border ${
                        isUser
                          ? "bg-orange-2xl border-slate-800 text-white"
                          : "bg-orange-sm border-orange-md text-orange-xl"
                      }`}
                    >
                      {isUser ? (
                        <User className="size-4" />
                      ) : (
                        <Bot className="size-4" />
                      )}
                    </div>

                    <div
                      className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        isUser
                          ? "bg-orange-2xl whitespace-pre-wrap text-white"
                          : "border border-slate-200/80 bg-slate-50/70 text-slate-700"
                      }`}
                    >
                      {isUser ? (
                        msg.content
                      ) : (
                        <MarkdownMessage content={msg.content} />
                      )}
                    </div>
                  </div>
                );
              })}

              {optimisticUserMsg && (
                <div className="flex flex-row-reverse items-start gap-3">
                  <div className="bg-orange-2xl flex size-8 shrink-0 items-center justify-center rounded-xl border border-slate-800 text-white">
                    <User className="size-4" />
                  </div>
                  <div className="bg-orange-2xl max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed text-white">
                    {optimisticUserMsg}
                  </div>
                </div>
              )}

              {sendMutation.isPending && (
                <div className="flex items-start gap-3">
                  <div className="bg-orange-sm border-orange-md text-orange-xl flex size-8 shrink-0 items-center justify-center rounded-xl border">
                    <Bot className="size-4" />
                  </div>
                  <div className="flex items-center gap-2 rounded-2xl border border-slate-200/80 bg-slate-50/70 px-4 py-3 text-xs text-slate-500">
                    <Loader2 className="text-orange-lg size-4 animate-spin" />
                    <span>Menganalisis data statistik Anda...</span>
                  </div>
                </div>
              )}

              {sendMutation.isError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-600">
                  {sendMutation.error.message}
                </div>
              )}

              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="border-t border-slate-100 bg-white p-4"
        >
          <div className="focus-within:border-orange-lg focus-within:ring-orange-sm flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 transition focus-within:bg-white focus-within:ring-4">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Tanyakan arti grafik CDF, persentil P75, atau boros macet..."
              disabled={sendMutation.isPending}
              className="text-orange-2xl flex-1 bg-transparent text-sm placeholder:text-slate-400 focus:outline-none disabled:opacity-50"
            />
            <Button
              type="submit"
              size="icon"
              disabled={!input.trim() || sendMutation.isPending}
              className="bg-orange-lg hover:bg-orange-xl size-8 shrink-0 cursor-pointer rounded-lg text-white shadow-none disabled:opacity-40"
            >
              <ArrowUp className="size-4" />
            </Button>
          </div>
        </form>
      </div>

      <div className="space-y-4 lg:col-span-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2">
            <Sparkles className="text-orange-lg size-4" />
            <h2 className="text-orange-2xl text-base font-semibold tracking-tight">
              Konteks Data Aktif AI
            </h2>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            AI otomatis membaca snapshot data berikut sebagai dasar jawaban:
          </p>

          {activeStats ? (
            <div className="mt-4 space-y-3 border-t border-slate-100 pt-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Skenario Aktif</span>
                <span className="text-orange-2xl font-semibold">
                  {activeStats.scenarioName}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Median (P50)</span>
                <span className="text-orange-2xl font-mono font-semibold">
                  Rp {activeStats.cdf.percentiles.p50.toLocaleString("id-ID")}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Persentil P75</span>
                <span className="text-orange-xl font-mono font-semibold">
                  Rp {activeStats.cdf.percentiles.p75.toLocaleString("id-ID")}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Akurasi Regresi</span>
                <span className="rounded bg-emerald-50 px-2 py-0.5 font-mono font-semibold text-emerald-700">
                  {activeStats.regression.rSquared}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Kalibrasi Log Harian</span>
                <span className="font-mono text-slate-600">
                  {activeStats.regression.sampleSize} catatan
                </span>
              </div>
            </div>
          ) : (
            <div className="bg-orange-sm/70 border-orange-md/70 text-orange-xl mt-4 rounded-xl border p-3.5 text-xs leading-relaxed">
              Belum ada skenario aktif tersimpan. Simpan simulasi Anda terlebih
              dahulu agar AI dapat menganalisis angka spesifik Anda.
            </div>
          )}
        </div>

        {messages.length > 0 && (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <h3 className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
              Pertanyaan Lanjutan
            </h3>
            <div className="mt-3 space-y-2">
              {SUGGESTED_PROMPTS.map((item) => (
                <button
                  key={item.title}
                  type="button"
                  disabled={sendMutation.isPending}
                  onClick={() => handleSend(item.question)}
                  className="hover:bg-orange-sm/50 hover:text-orange-xl w-full cursor-pointer rounded-lg border border-slate-100 px-3 py-2 text-left text-xs font-medium text-slate-600 transition disabled:opacity-50"
                >
                  {item.title}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
