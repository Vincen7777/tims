import { useState, useEffect } from "react";

interface DateFilterProps {
  onChange: (dateFrom?: string, dateTo?: string) => void;
  defaultMonth?: number;
  defaultYear?: number;
}

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];
const currentYear = new Date().getFullYear();
const years = Array.from({ length: 5 }, (_, i) => currentYear - i);

export default function DateFilter({
  onChange,
  defaultMonth,
  defaultYear,
}: DateFilterProps) {
  const [mode, setMode] = useState<"all" | "month">("all");
  const [month, setMonth] = useState(defaultMonth || new Date().getMonth() + 1);
  const [year, setYear] = useState(defaultYear || currentYear);

  useEffect(() => {
    if (defaultMonth) setMonth(defaultMonth);
    if (defaultYear) setYear(defaultYear);
  }, [defaultMonth, defaultYear]);

  const apply = (newMode: "all" | "month", m?: number, y?: number) => {
    setMode(newMode);
    if (m !== undefined) setMonth(m);
    if (y !== undefined) setYear(y);

    if (newMode === "all") {
      onChange(undefined, undefined);
    } else {
      const mm = m ?? month;
      const yy = y ?? year;
      const dateFrom = `${yy}-${String(mm).padStart(2, "0")}-01`;
      const lastDay = new Date(yy, mm, 0).getDate();
      const dateTo = `${yy}-${String(mm).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
      onChange(dateFrom, dateTo);
    }
  };

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <button
        onClick={() => apply("all")}
        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
          mode === "all"
            ? "bg-primary text-white"
            : "bg-white border border-neutral-300 text-neutral-600"
        }`}
      >
        Semua
      </button>
      <div className={`flex items-center gap-1`}>
        <button
          onClick={() => apply("month")}
          className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-neutral-300 text-neutral-600"
        >
          Bulan
        </button>
        <select
          value={month}
          onChange={(e) => apply("month", parseInt(e.target.value))}
          className="px-2 py-1.5 border border-neutral-300 rounded-lg text-xs bg-white"
        >
          {MONTHS.map((m, i) => (
            <option key={i} value={i + 1}>
              {m}
            </option>
          ))}
        </select>
        <select
          value={year}
          onChange={(e) => apply("month", undefined, parseInt(e.target.value))}
          className="px-2 py-1.5 border border-neutral-300 rounded-lg text-xs bg-white"
        >
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
