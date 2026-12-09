import type { RegressionSummary } from "./types";

interface RegressionModelCardProps {
  data: RegressionSummary;
}

export default function RegressionModelCard({
  data,
}: RegressionModelCardProps) {
  const isStrongFit = data.rSquaredValue >= 0.75;

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-orange-2xl text-lg font-semibold tracking-tight">
              Model Regresi Linear Berganda BBM
            </h2>
            <p className="mt-0.5 text-xs text-slate-400 md:text-sm">
              Perkiraan pemakaian BBM harian berdasarkan jarak dan kondisi macet.
            </p>
          </div>

          {data.isCalibratedFromLogs ? (
            <span className="bg-orange-sm text-orange-xl border-orange-md shrink-0 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium">
              {data.sampleSize} Log Aktual
            </span>
          ) : (
            <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-500">
              Estimasi Dasar
            </span>
          )}
        </div>

        {/* Formula Box */}
        <div className="text-orange-2xl rounded-xl bg-slate-50 px-5 py-4 font-mono text-sm leading-relaxed font-semibold">
          <div>{data.equationLines[0]}</div>
          <div className="pl-12">{data.equationLines[1]}</div>
        </div>

        {/* Dynamic R-Squared Badge */}
        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`inline-flex items-center rounded-lg px-3 py-1 font-mono text-xs font-semibold ${
              isStrongFit
                ? "bg-emerald-50 text-emerald-700"
                : "bg-amber-50 text-amber-700"
            }`}
          >
            {data.rSquared}
          </span>
          <span className="text-xs text-slate-500">
            {data.rSquaredDescription}
          </span>
        </div>

        {/* Coefficients Table */}
        <div className="overflow-x-auto border-t border-slate-100 pt-2">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="text-xs font-medium tracking-wider text-slate-400 uppercase">
                <th className="py-2.5 pr-4 font-medium">Variabel</th>
                <th className="px-4 py-2.5 font-medium">Koefisien</th>
                <th className="py-2.5 pl-4 font-medium">Satuan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {data.coefficients.map((item) => (
                <tr
                  key={item.symbol}
                  className="transition hover:bg-slate-50/60"
                >
                  <td className="py-3 pr-4 text-slate-600">
                    <span className="mr-2 font-mono text-xs text-slate-400">
                      {item.symbol}
                    </span>
                    {item.variable}
                  </td>
                  <td className="text-orange-2xl px-4 py-3 font-mono font-semibold">
                    {item.coefficient}
                  </td>
                  <td className="py-3 pl-4 font-mono text-xs text-slate-400">
                    {item.unit}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Footnote Alert Box */}
      <div className="bg-orange-sm/70 border-orange-md/70 text-orange-xl mt-4 rounded-xl border px-4 py-3 text-xs leading-relaxed">
        {data.footnote}
      </div>
    </div>
  );
}
