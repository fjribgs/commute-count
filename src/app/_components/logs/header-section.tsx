"use client";

import { ChevronDown, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { MonthOption } from "./types";

interface HeaderSectionProps {
  months: MonthOption[];
  selectedMonth: MonthOption;
  loggedCount: number;
  canLog: boolean;
  onSelectMonth: (monthId: string) => void;
  onOpenLogModal: () => void;
}

export default function HeaderSection({
  months,
  selectedMonth,
  loggedCount,
  canLog,
  onSelectMonth,
  onOpenLogModal,
}: HeaderSectionProps) {
  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-orange-2xl text-3xl font-bold tracking-tight">
          Catatan Perjalanan Harian
        </h1>
        <p className="text-sm text-slate-500">
          Ubah catatan perjalanan harian menjadi prediksi biaya BBM yang semakin
          akurat.
        </p>
      </div>

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="outline"
                  className="text-orange-2xl h-9 cursor-pointer gap-2 rounded-lg border-slate-200 bg-white px-3.5 text-sm font-medium shadow-none hover:bg-slate-50"
                />
              }
            >
              <span>{selectedMonth.label}</span>
              <ChevronDown className="size-4 text-slate-500" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="min-w-44">
              {months.map((month) => (
                <DropdownMenuItem
                  key={month.id}
                  onClick={() => onSelectMonth(month.id)}
                  className={`cursor-pointer ${
                    month.id === selectedMonth.id
                      ? "bg-orange-sm text-orange-xl font-medium"
                      : ""
                  }`}
                >
                  {month.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <span className="text-xs font-medium text-slate-500">
            {loggedCount} hari perjalanan tercatat
          </span>
        </div>

        <Button
          onClick={onOpenLogModal}
          disabled={!canLog}
          className="bg-orange-lg hover:bg-orange-lg/90 text-orange-2xl h-9.5 cursor-pointer rounded-lg px-4 font-semibold shadow-none disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="mr-1.5 size-4" />
          <span>Catat Perjalanan Hari Ini</span>
        </Button>
      </div>
    </section>
  );
}
