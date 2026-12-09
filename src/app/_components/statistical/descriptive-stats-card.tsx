import type { DescriptiveStatRow } from "./types";

interface DescriptiveStatsCardProps {
  rows: DescriptiveStatRow[];
  scenarioName?: string;
}

export default function DescriptiveStatsCard({
  rows,
  scenarioName,
}: DescriptiveStatsCardProps) {
  const subtitle = scenarioName
    ? `${scenarioName} · Rupiah Indonesia (Rp)`
    : "Biaya BBM bulanan · Rupiah Indonesia (Rp)";

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
      <div className="p-6 pb-4">
        <h2 className="text-orange-2xl text-lg font-semibold tracking-tight">
          Ringkasan Statistik Deskriptif &amp; Inferensial
        </h2>
        <p className="mt-0.5 text-xs text-slate-400 md:text-sm">{subtitle}</p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-y border-slate-100 bg-slate-50/70 text-xs font-medium tracking-wider text-slate-400 uppercase">
              <th className="px-6 py-3 font-medium">Statistik</th>
              <th className="px-6 py-3 font-medium">Nilai</th>
              <th className="px-6 py-3 font-medium">Interpretasi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {rows.map((row) => (
              <tr key={row.id} className="transition hover:bg-slate-50/70">
                <td className="px-6 py-3.5 text-slate-600">{row.label}</td>
                <td className="text-orange-2xl px-6 py-3.5 font-mono font-semibold">
                  {row.value}
                </td>
                <td className="px-6 py-3.5 text-xs text-slate-400 md:text-sm">
                  {row.interpretation}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
