import { useEffect, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Download } from "lucide-react";
import { api } from "../lib/api";
import { toast } from "../store/toastStore";

export default function StatistikPage() {
  const [summary, setSummary] = useState<any>(null);
  const [trend, setTrend] = useState<any[]>([]);

  useEffect(() => {
    api
      .get<any>("/statistik/summary")
      .then(setSummary)
      .catch(() => toast.error("Gagal memuat statistik"));
    api
      .get<any[]>("/statistik/tren?granularity=month")
      .then(setTrend)
      .catch(() => {});
  }, []);

  const handleExport = async () => {
    try {
      const token = localStorage.getItem("tims_token");
      const res = await fetch("http://localhost:3001/api/v1/export/pdf", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ period: "all" }),
      });
      const blob = await res.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "laporan-statistik.pdf";
      a.click();
      toast.success("PDF diunduh");
    } catch {
      toast.error("Export gagal");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-xl md:text-2xl font-bold text-neutral-900">
          Statistik & Analytics
        </h1>
        <button
          onClick={handleExport}
          className="flex items-center gap-2 px-3 py-2 bg-primary text-white rounded-lg text-xs font-medium"
        >
          <Download size={14} /> Export PDF
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-4">
        {[
          {
            title: "Match Rate",
            value: `${summary?.matchRate || 0}%`,
            color: "text-success",
          },
          {
            title: "Rata-rata Selisih DPP",
            value: new Intl.NumberFormat("id-ID", {
              style: "currency",
              currency: "IDR",
            }).format(summary?.rataRataSelisihDpp || 0),
            color: "text-warning",
          },
          {
            title: "Total Eksposur Selisih",
            value: new Intl.NumberFormat("id-ID", {
              style: "currency",
              currency: "IDR",
            }).format(summary?.totalEksposurSelisih || 0),
            color: "text-danger",
          },
        ].map((s, i) => (
          <div
            key={i}
            className="bg-white rounded-xl border border-neutral-300 p-4 md:p-5 shadow-sm"
          >
            <p className="text-xs md:text-sm text-neutral-600">{s.title}</p>
            <p
              className={`text-xl md:text-2xl font-bold mt-1 ${s.color} truncate`}
            >
              {s.value}
            </p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-neutral-300 p-4 md:p-5 shadow-sm">
        <h3 className="text-base md:text-lg font-semibold mb-4">
          Tren Nilai Faktur Bulanan
        </h3>
        <ResponsiveContainer width="100%" height={350}>
          <LineChart data={trend}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="period" tick={{ fontSize: 10 }} />
            <YAxis tick={{ fontSize: 10 }} />
            <Tooltip />
            <Line
              type="monotone"
              dataKey="total_faktur"
              stroke="#1A56DB"
              name="Total Faktur"
              strokeWidth={2}
              dot={{ r: 3 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
