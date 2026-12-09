"use client";

import * as React from "react";
import { formatRupiahNumber } from "./data";
import type { ChartDayPoint } from "./types";

interface CumulativeCostChartProps {
  monthLabel: string;
  totalDaysInMonth: number;
  points: ChartDayPoint[];
}

const SVG_WIDTH = 920;
const SVG_HEIGHT = 264;
const PAD_LEFT = 58;
const PAD_RIGHT = 24;
const PAD_TOP = 24;
const PAD_BOTTOM = 34;

export default function CumulativeCostChart({
  monthLabel,
  totalDaysInMonth,
  points,
}: CumulativeCostChartProps) {
  const [hoveredDay, setHoveredDay] = React.useState<number | null>(null);

  const actualPoints = React.useMemo(
    () => points.filter((p) => p.actualCumulative !== null),
    [points],
  );

  const latestActualPoint =
    actualPoints.length > 0 ? actualPoints[actualPoints.length - 1] : undefined;

  const activePoint = React.useMemo(() => {
    if (hoveredDay !== null) {
      return points.find((p) => p.day === hoveredDay) ?? latestActualPoint;
    }
    return latestActualPoint;
  }, [hoveredDay, points, latestActualPoint]);

  const maxDataValue = React.useMemo(() => {
    let highest = 360000;
    for (const point of points) {
      highest = Math.max(
        highest,
        point.ciUpper,
        point.expectedCumulative,
        point.actualCumulative ?? 0,
      );
    }
    return Math.ceil(highest / 90000) * 90000;
  }, [points]);

  const yTicks = React.useMemo(() => {
    const step = maxDataValue / 4;
    return [0, step, step * 2, step * 3, maxDataValue];
  }, [maxDataValue]);

  const xTicks = React.useMemo(() => {
    const base = [1, 5, 10, 15, 20, 25];
    if (!base.includes(totalDaysInMonth)) {
      base.push(totalDaysInMonth);
    }
    return base;
  }, [totalDaysInMonth]);

  const plotWidth = SVG_WIDTH - PAD_LEFT - PAD_RIGHT;
  const plotHeight = SVG_HEIGHT - PAD_TOP - PAD_BOTTOM;

  const xForDay = React.useCallback(
    (day: number) =>
      PAD_LEFT +
      ((day - 1) / Math.max(1, totalDaysInMonth - 1)) * plotWidth,
    [totalDaysInMonth, plotWidth],
  );

  const yForValue = React.useCallback(
    (value: number) =>
      PAD_TOP + plotHeight - (value / Math.max(1, maxDataValue)) * plotHeight,
    [maxDataValue, plotHeight],
  );

  const confidenceAreaPath = React.useMemo(() => {
    if (points.length === 0) return "";
    const upper = points
      .map(
        (p, idx) =>
          `${idx === 0 ? "M" : "L"} ${xForDay(p.day).toFixed(1)} ${yForValue(p.ciUpper).toFixed(1)}`,
      )
      .join(" ");
    const lower = [...points]
      .reverse()
      .map(
        (p) =>
          `L ${xForDay(p.day).toFixed(1)} ${yForValue(p.ciLower).toFixed(1)}`,
      )
      .join(" ");
    return `${upper} ${lower} Z`;
  }, [points, xForDay, yForValue]);

  const expectedLinePath = React.useMemo(() => {
    if (points.length === 0) return "";
    return points
      .map(
        (p, idx) =>
          `${idx === 0 ? "M" : "L"} ${xForDay(p.day).toFixed(1)} ${yForValue(p.expectedCumulative).toFixed(1)}`,
      )
      .join(" ");
  }, [points, xForDay, yForValue]);

  const actualLinePath = React.useMemo(() => {
    if (actualPoints.length === 0) return "";
    return actualPoints
      .map(
        (p, idx) =>
          `${idx === 0 ? "M" : "L"} ${xForDay(p.day).toFixed(1)} ${yForValue(p.actualCumulative ?? 0).toFixed(1)}`,
      )
      .join(" ");
  }, [actualPoints, xForDay, yForValue]);

  const isBelowExpected =
    latestActualPoint?.actualCumulative !== null &&
    latestActualPoint !== undefined &&
    (latestActualPoint.actualCumulative ?? 0) <=
      latestActualPoint.expectedCumulative;

  const handleMouseMove = (event: React.MouseEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const relX = ((event.clientX - rect.left) / rect.width) * SVG_WIDTH;
    const clampedX = Math.min(Math.max(relX, PAD_LEFT), PAD_LEFT + plotWidth);
    const ratio = (clampedX - PAD_LEFT) / plotWidth;
    const nearestDay = Math.round(1 + ratio * (totalDaysInMonth - 1));
    setHoveredDay(Math.min(Math.max(nearestDay, 1), totalDaysInMonth));
  };

  const activeValue =
    activePoint?.actualCumulative !== null && activePoint !== undefined
      ? activePoint.actualCumulative
      : activePoint?.expectedCumulative;

  const activeX = activePoint ? xForDay(activePoint.day) : 0;
  const activeY =
    activeValue !== undefined ? yForValue(activeValue) : PAD_TOP + plotHeight;

  const tooltipLeftPct = (activeX / SVG_WIDTH) * 100;
  const tooltipTopPct = (activeY / SVG_HEIGHT) * 100;
  const alignTooltipLeft = tooltipLeftPct > 74;

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-start">
        <div>
          <h2 className="text-orange-2xl text-base font-semibold tracking-tight">
            Biaya BBM Kumulatif: Aktual vs. Pita Kepercayaan Prediksi
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            {monthLabel} ·{" "}
            {latestActualPoint
              ? isBelowExpected
                ? "Pengeluaran aktual Anda berada di bawah jalur ekspektasi."
                : "Pengeluaran aktual Anda melampaui jalur ekspektasi."
              : "Belum ada perjalanan tercatat bulan ini — garis putus-putus menampilkan ekspektasi dari rute & kendaraan aktif."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <span className="bg-orange-md/55 inline-block h-2.5 w-3.5 rounded-xs" />
            <span>Pita Kepercayaan 95%</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-block w-4 border-t-2 border-dashed border-slate-400" />
            <span>Jalur Ekspektasi Prediksi</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="bg-orange-lg inline-block h-0.5 w-4 rounded-full" />
            <span>Pengeluaran Aktual Tercatat</span>
          </div>
        </div>
      </div>

      <div className="relative mt-5 w-full select-none">
        <svg
          viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
          className="h-auto w-full overflow-visible"
          role="img"
          aria-label="Grafik biaya BBM kumulatif aktual terhadap pita kepercayaan prediksi"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoveredDay(null)}
        >
          {yTicks.map((tick) => {
            const y = yForValue(tick);
            const label = `Rp ${Math.round(tick / 1000)}rb`;
            return (
              <g key={tick}>
                <line
                  x1={PAD_LEFT}
                  x2={SVG_WIDTH - PAD_RIGHT}
                  y1={y}
                  y2={y}
                  stroke="#F1F5F9"
                  strokeWidth={1}
                />
                <text
                  x={PAD_LEFT - 12}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 font-mono text-[10px]"
                >
                  {label}
                </text>
              </g>
            );
          })}

          {confidenceAreaPath && (
            <path d={confidenceAreaPath} fill="#FFA001" fillOpacity={0.14} />
          )}

          {expectedLinePath && (
            <path
              d={expectedLinePath}
              fill="none"
              stroke="#94A3B8"
              strokeWidth={1.75}
              strokeDasharray="5 4"
            />
          )}

          {actualLinePath && (
            <path
              d={actualLinePath}
              fill="none"
              stroke="#FFA001"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {activePoint && activeValue !== undefined && (
            <g>
              <line
                x1={activeX}
                x2={activeX}
                y1={PAD_TOP}
                y2={SVG_HEIGHT - PAD_BOTTOM}
                stroke="#E2E8F0"
                strokeWidth={1}
                strokeDasharray="4 4"
              />
              <circle
                cx={activeX}
                cy={activeY}
                r={4.5}
                fill={
                  activePoint.actualCumulative !== null ? "#FFA001" : "#94A3B8"
                }
                stroke="#FFFFFF"
                strokeWidth={2}
              />
            </g>
          )}

          {xTicks.map((day) => {
            const x = xForDay(day);
            return (
              <text
                key={day}
                x={x}
                y={SVG_HEIGHT - 8}
                textAnchor="middle"
                className="fill-slate-400 font-mono text-[10px]"
              >
                Hari {day}
              </text>
            );
          })}
        </svg>

        {activePoint && activeValue !== undefined && (
          <div
            className="pointer-events-none absolute z-10 rounded-lg bg-[#0F172A] px-3.5 py-2 text-xs text-white shadow-lg transition-all duration-75"
            style={{
              left: `${tooltipLeftPct}%`,
              top: `${Math.max(tooltipTopPct - 18, 4)}%`,
              transform: alignTooltipLeft
                ? "translate(-105%, -50%)"
                : "translate(-50%, -100%)",
            }}
          >
            <div className="flex items-center gap-2.5 whitespace-nowrap">
              <span className="text-slate-300">
                {activePoint.actualCumulative !== null ? "Aktual" : "Ekspektasi"}
              </span>
              <span className="font-mono font-semibold">
                Rp {formatRupiahNumber(activeValue)}
              </span>
            </div>
            <div className="mt-0.5 whitespace-nowrap text-[10px] text-slate-400">
              Hari ke-{activePoint.day} · Prediksi Rp{" "}
              {formatRupiahNumber(activePoint.expectedCumulative)}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
