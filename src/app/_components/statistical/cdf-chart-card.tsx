"use client";

import { useState } from "react";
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
import type { CdfDataPoint, CdfSummary } from "./types";

interface CdfChartCardProps {
  data: CdfSummary;
}

const formatCurrencyShort = (val: number) => `Rp ${Math.round(val / 1000)} rb`;
const formatCurrencyFull = (val: number) =>
  `Rp ${val.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function CdfChartCard({ data }: CdfChartCardProps) {
  const [isChartHovered, setIsChartHovered] = useState(false);

  const activePoint = data.points.find(
    (p) => p.percentileLabel === data.activePercentile,
  );

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
      <div className="mb-4">
        <h2 className="text-orange-2xl text-lg font-semibold tracking-tight">
          Peluang Biaya Bulanan
        </h2>
        <p className="mt-0.5 text-xs text-slate-400 md:text-sm">
          Seberapa besar kemungkinan biaya bulanan Anda berada di bawah batas tertentu?
        </p>
      </div>

      <div
        className="relative h-64 w-full"
        onMouseEnter={() => setIsChartHovered(true)}
        onMouseLeave={() => setIsChartHovered(false)}
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data.points}
            margin={{ top: 10, right: 16, left: -12, bottom: 8 }}
            onMouseMove={(state) => {
              if (state?.isTooltipActive) {
                setIsChartHovered(true);
              }
            }}
            onMouseLeave={() => setIsChartHovered(false)}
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
              tickFormatter={(val) => `${val}%`}
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#64748B", fontSize: 11, fontFamily: "monospace" }}
            />

            <Tooltip
              cursor={{
                stroke: "#94A3B8",
                strokeWidth: 1,
                strokeDasharray: "4 4",
              }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const point = payload[0]?.payload as CdfDataPoint | undefined;
                if (!point) return null;

                const overBudgetProb = Math.max(0, 100 - point.probability);

                return (
                  <div className="bg-orange-2xl min-w-52 rounded-xl border border-slate-800 p-3.5 text-xs text-slate-100 shadow-xl">
                    <div className="mb-2 flex items-center justify-between gap-3 border-b border-slate-800 pb-2">
                      <span className="text-slate-400">Batas Biaya</span>
                      <span className="font-mono font-semibold text-white">
                        {formatCurrencyFull(point.cost)}
                      </span>
                    </div>

                    <div className="space-y-1.5 font-mono">
                      <div className="flex items-center justify-between gap-4">
                        <span className="font-sans text-slate-400">
                          Peluang Aman (≤)
                        </span>
                        <span className="text-orange-lg font-semibold">
                          {point.probability}%
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <span className="font-sans text-slate-400">
                          Risiko Melebihi (&gt;)
                        </span>
                        <span className="text-slate-300">
                          {overBudgetProb}%
                        </span>
                      </div>
                      {point.percentileLabel && (
                        <div className="mt-2 flex items-center justify-between border-t border-slate-800 pt-1.5">
                          <span className="font-sans text-slate-400">
                            Titik Kuantil
                          </span>
                          <span className="bg-orange-lg/20 text-orange-lg rounded px-1.5 py-0.5 font-semibold">
                            {point.percentileLabel}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              }}
            />

            {activePoint && !isChartHovered && (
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

            {activePoint && !isChartHovered && (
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

        {/* Floating Percentile Callout Card — otomatis hilang saat grafik di-hover */}
        <div
          className={`bg-orange-2xl pointer-events-none absolute right-5 bottom-8 w-44 rounded-xl p-3.5 text-xs shadow-lg transition-all duration-200 ${
            isChartHovered
              ? "translate-y-1 opacity-0"
              : "translate-y-0 opacity-100"
          }`}
        >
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
