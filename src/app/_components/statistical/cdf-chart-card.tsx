"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CdfSummary } from "./types";

interface CdfChartCardProps {
  data: CdfSummary;
}

const formatCurrencyShort = (val: number) => `Rp ${Math.round(val / 1000)} rb`;
const formatCurrencyFull = (val: number) => `Rp ${val.toLocaleString("id-ID")}`;

export default function CdfChartCard({ data }: CdfChartCardProps) {
  const activePoint = data.points.find(
    (p) => p.percentileLabel === data.activePercentile,
  );

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
      <div className="mb-4">
        <h2 className="text-orange-2xl text-lg font-semibold tracking-tight">
          Fungsi Distribusi Kumulatif (CDF)
        </h2>
        <p className="mt-0.5 text-xs text-slate-400 md:text-sm">
          Seberapa besar peluang biaya bulanan di bawah batas tertentu?
        </p>
      </div>

      <div className="relative h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data.points}
            margin={{ top: 10, right: 16, left: -12, bottom: 8 }}
          >
            <defs>
              <linearGradient
                id="cdfOrangeGradient"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="5%" stopColor="#FFA001" stopOpacity={0.22} />
                <stop offset="95%" stopColor="#FFF5E5" stopOpacity={0.35} />
              </linearGradient>
            </defs>

            <CartesianGrid
              vertical={false}
              stroke="#F1F5F9"
              strokeDasharray="0"
            />

            <XAxis
              dataKey="cost"
              type="number"
              domain={["dataMin", "dataMax"]}
              tickCount={5}
              tickFormatter={formatCurrencyShort}
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#64748B", fontSize: 11, fontFamily: "monospace" }}
              dy={8}
            />

            <YAxis
              domain={[0, 100]}
              ticks={[0, 25, 50, 75, 100]}
              tickFormatter={(val: string) => `${val}%`}
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#64748B", fontSize: 11, fontFamily: "monospace" }}
            />

            <Tooltip
              formatter={(value) => [`${Number(value ?? 0)}%`, "Peluang Kumulatif"]}
              labelFormatter={(label) =>
                `Biaya: ${formatCurrencyFull(Number(label ?? 0))}`
              }
              contentStyle={{
                backgroundColor: "#0F172A",
                borderColor: "#1E293B",
                borderRadius: "0.75rem",
                color: "#F8FAFC",
                fontSize: "12px",
              }}
              itemStyle={{ color: "#FFA001", fontFamily: "monospace" }}
            />

            {activePoint && (
              <>
                <ReferenceLine
                  y={activePoint.probability}
                  stroke="#CBD5E1"
                  strokeDasharray="4 4"
                />
                <ReferenceLine
                  x={activePoint.cost}
                  stroke="#CBD5E1"
                  strokeDasharray="4 4"
                />
              </>
            )}

            <Area
              type="monotone"
              dataKey="probability"
              stroke="#FFA001"
              strokeWidth={2.5}
              fill="url(#cdfOrangeGradient)"
              activeDot={{
                r: 5,
                fill: "#FFA001",
                stroke: "#FFFFFF",
                strokeWidth: 2,
              }}
            />

            {activePoint && (
              <ReferenceDot
                x={activePoint.cost}
                y={activePoint.probability}
                r={5}
                fill="#FFA001"
                stroke="#FFFFFF"
                strokeWidth={2}
              />
            )}
          </AreaChart>
        </ResponsiveContainer>

        {/* Floating Percentile Callout Card */}
        <div className="bg-orange-2xl pointer-events-none absolute right-5 bottom-8 w-44 rounded-xl p-3.5 text-xs shadow-lg">
          <div className="space-y-2 font-mono">
            {(
              [
                { key: "P50", val: data.percentiles.p50 },
                { key: "P75", val: data.percentiles.p75 },
                { key: "P90", val: data.percentiles.p90 },
                { key: "P95", val: data.percentiles.p95 },
              ] as const
            ).map((item) => {
              const isHighlighted = item.key === data.activePercentile;
              return (
                <div
                  key={item.key}
                  className="flex items-center justify-between"
                >
                  <span
                    className={
                      isHighlighted
                        ? "text-orange-lg font-semibold"
                        : "text-slate-400"
                    }
                  >
                    {item.key}
                  </span>
                  <span
                    className={
                      isHighlighted
                        ? "font-semibold text-white"
                        : "text-slate-200"
                    }
                  >
                    {formatCurrencyFull(item.val)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <p className="mt-3 text-center text-xs text-slate-400">
        Biaya BBM bulanan (Rp)
      </p>
    </div>
  );
}
