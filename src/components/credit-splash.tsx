"use client";

import { useEffect, useState } from "react";

export function CreditSplash() {
  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const hasSeenCredit = sessionStorage.getItem("credit_shown");
    if (!hasSeenCredit) {
      setVisible(true);

      const t1 = setTimeout(() => setStep(1), 300);   // Judul / Dibuat oleh
      const t2 = setTimeout(() => setStep(2), 1000);  // Nama mahasiswa
      const t3 = setTimeout(() => setStep(3), 1800);
      const t4 = setTimeout(() => setStep(4), 2500);
      const t5 = setTimeout(() => setStep(5), 3200);
      const t6 = setTimeout(() => setStep(6), 3900);
      const t7 = setTimeout(() => handleClose(), 8000); 

      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
        clearTimeout(t3);
        clearTimeout(t4);
      };
    }
  }, []);

  const handleClose = () => {
    sessionStorage.setItem("credit_shown", "true");
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white text-zinc-900 p-6 text-center">
      <div className="max-w-md space-y-6">
        <div
          className={`flex items-center justify-center gap-3 transition-all duration-700 mb-10 ${
            step >= 1 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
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
            step >= 2 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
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
            step >= 3 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
          }`}
        >
          <p className="text-xs uppercase tracking-widest text-zinc-400">
            Dibuat Oleh
          </p>
          <h2 className="mt-1 text-2xl font-bold">Nabil Rizky Ramadhan Setiawan</h2>
          <p className="text-sm text-zinc-500">NIM: 2403272</p>
        </div>

        <div
          className={`transition-all duration-700 ${
            step >= 4 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
          }`}
        >
          <p className="text-xs uppercase tracking-widest text-zinc-400">
            Dibuat Oleh
          </p>
          <h2 className="mt-1 text-2xl font-bold">Rafi Islami Pasha Dini Hari Putra</h2>
          <p className="text-sm text-zinc-500">NIM: 2404777</p>
        </div>

        <div
          className={`border-t border-zinc-200 pt-5 transition-all duration-700 ${
            step >= 5 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
          }`}
        >
          <p className="text-sm uppercase tracking-widest text-zinc-400">
            Dosen Pengampu
          </p>
          <p className="mt-1 text-2xl font-semibold">Muh. Asriadi AM, S.Pd., M.Pd.</p>
        </div>

        <button
          onClick={handleClose}
          className={`mt-4 rounded-lg bg-orange-lg px-5 py-2 text-sm font-medium text-white hover:bg-zinc-700 transition-all duration-700 ${
            step >= 6 ? "opacity-100" : "opacity-0 pointer-events-none"
          }`}
        >
          Masuk
        </button>
      </div>
    </div>
  );
}