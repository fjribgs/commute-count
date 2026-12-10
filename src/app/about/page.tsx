"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AboutPage() {
  const [step, setStep] = useState(0);
  const router = useRouter();

  useEffect(() => {
    const t1 = setTimeout(() => setStep(1), 150);
    const t2 = setTimeout(() => setStep(2), 400);
    const t3 = setTimeout(() => setStep(3), 650);
    const t4 = setTimeout(() => setStep(4), 900);
    const t5 = setTimeout(() => setStep(5), 1150);
    const t6 = setTimeout(() => setStep(6), 1400);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
      clearTimeout(t5);
      clearTimeout(t6);
    };
  }, []);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-white p-6 text-center text-zinc-900">
      <div className="max-w-md space-y-6">
        <div
          className={`mb-10 flex items-center justify-center gap-3 transition-all duration-700 ${
            step >= 1 ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
          }`}
        >
          <img
            src="/oil.png"
            alt="CommuteCount Logo"
            className="h-12 w-12 object-contain"
          />
          <span className="text-3xl font-bold tracking-tight text-zinc-900">
            CommuteCount
          </span>
        </div>

        <div
          className={`transition-all duration-700 ${
            step >= 2 ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
          }`}
        >
          <p className="text-xs uppercase tracking-widest text-zinc-400">
            Dibuat Oleh
          </p>
          <h2 className="mt-1 text-2xl font-bold">Fajri Bagaskara Budi</h2>
          <p className="text-sm text-zinc-500">NIM: 2403807</p>
        </div>

        <div
          className={`transition-all duration-700 ${
            step >= 3 ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
          }`}
        >
          <p className="text-xs uppercase tracking-widest text-zinc-400">
            Dibuat Oleh
          </p>
          <h2 className="mt-1 text-2xl font-bold">
            Nabil Rizky Ramadhan Setiawan
          </h2>
          <p className="text-sm text-zinc-500">NIM: 2403272</p>
        </div>

        <div
          className={`transition-all duration-700 ${
            step >= 4 ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
          }`}
        >
          <p className="text-xs uppercase tracking-widest text-zinc-400">
            Dibuat Oleh
          </p>
          <h2 className="mt-1 text-2xl font-bold">
            Rafi Islami Pasha Dini Hari Putra
          </h2>
          <p className="text-sm text-zinc-500">NIM: 2404777</p>
        </div>

        <div
          className={`border-t border-zinc-200 pt-5 transition-all duration-700 ${
            step >= 5 ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
          }`}
        >
          <p className="text-sm uppercase tracking-widest text-zinc-400">
            Dosen Pengampu
          </p>
          <p className="mt-1 text-2xl font-semibold">
            Dr. Muh. Asriadi AM, S.Pd., M.Pd.
          </p>
        </div>

        <div
          className={`pt-2 transition-all duration-700 ${
            step >= 6 ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
        >
          <Button
            onClick={() => router.back()}
            variant="outline"
            className="cursor-pointer gap-2"
          >
            <ArrowLeft className="size-4" />
            Kembali
          </Button>
        </div>
      </div>
    </div>
  );
}
