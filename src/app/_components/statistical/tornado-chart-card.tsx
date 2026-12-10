"use client";

import {
  Bar,
  BarChart,
  LabelList,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TornadoSummary } from "./types";

interface TornadoChartCardProps {
  data: TornadoSummary;
}

const formatDeltaLabel = (val: number) => {
  const inThousands = Math.round(val / 1000);
  if (inThousands === 0) return "0";
  return inThousands > 0 ? `+${inThousands} rb` : `${inThousands} rb`;
};

export default function TornadoChartCard({ data }: TornadoChartCardProps) {
  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
      <div>
        <h2 className="text-orange-2xl text-lg font-semibold tracking-tight">
          Faktor Penentu Biaya Bulanan
        </h2>
        <p className="mt-0.5 text-xs text-slate-400 md:text-sm">
          Faktor apa yang paling memengaruhi biaya bulanan Anda?
        </p>

        {/* Legend Header */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-xs bg-slate-300" />
              <span>Lebih rendah</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="bg-orange-lg size-2.5 rounded-xs" />
              <span>Lebih tinggi</span>
            </div>
          </div>
          <span className="text-slate-400">Dampak biaya bulanan (Rp)</span>
        </div>
      </div>

      <div className="my-2 h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data.factors}
            layout="vertical"
            stackOffset="sign"
            margin={{ top: 8, right: 24, left: 0, bottom: 8 }}
            barSize={26}
          >
            <XAxis
              type="number"
              domain={[
                (dataMin: number) =>
                  Math.floor((dataMin * 1.15) / 10000) * 10000,
                (dataMax: number) =>
                  Math.ceil((dataMax * 1.15) / 10000) * 10000,
              ]}
              tickCount={5}
              tickFormatter={formatDeltaLabel}
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#64748B", fontSize: 11, fontFamily: "monospace" }}
            />

            <YAxis
              type="category"
              dataKey="label"
              width={150}
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#334155", fontSize: 12, fontWeight: 500 }}
            />

            <Tooltip
              cursor={{ fill: "#F8FAFC" }}
              formatter={(value, name) => {
                const num = Number(value ?? 0);
                const sign = num > 0 ? "+" : num < 0 ? "-" : "";
                const formattedRp = `${sign}Rp ${Math.abs(num).toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                return [
                  formattedRp,
                  name === "lowImpact" ? "Skenario Optimis (Input Rendah)" : "Skenario Pesimis (Input Tinggi)",
                ];
              }}
              contentStyle={{
                backgroundColor: "#0F172A",
                borderColor: "#1E293B",
                borderRadius: "0.75rem",
                color: "#F8FAFC",
                fontSize: "12px",
              }}
              itemStyle={{ fontFamily: "monospace" }}
            />

            <ReferenceLine x={0} stroke="#CBD5E1" strokeWidth={1.5} />

            <Bar
              dataKey="lowImpact"
              stackId="tornado"
              fill="#CBD5E1"
              radius={[4, 0, 0, 4]}
            >
              <LabelList
                dataKey="lowImpact"
                position="insideLeft"
                formatter={(val) => formatDeltaLabel(Number(val ?? 0))}
                style={{
                  fill: "#334155",
                  fontSize: "11px",
                  fontFamily: "monospace",
                  fontWeight: 500,
                }}
              />
            </Bar>

            <Bar
              dataKey="highImpact"
              stackId="tornado"
              fill="#FFA001"
              radius={[0, 4, 4, 0]}
            >
              <LabelList
                dataKey="highImpact"
                position="insideRight"
                formatter={(val) => formatDeltaLabel(Number(val ?? 0))}
                style={{
                  fill: "#0F172A",
                  fontSize: "11px",
                  fontFamily: "monospace",
                  fontWeight: 600,
                }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <p className="text-xs text-slate-400">{data.insightText}</p>
    </div>
  );
}
