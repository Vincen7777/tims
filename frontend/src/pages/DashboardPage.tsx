import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  FileText,
  CheckCircle,
  AlertTriangle,
  Clock,
  Download,
  Trash2,
} from "lucide-react";
import { api } from "../lib/api";
import { StatusBadge, formatCurrency, selisihColor } from "../lib/utils";
import {
  KpiCardSkeleton,
  TableSkeleton,
  ChartSkeleton,
} from "../components/Skeleton";
import { toast } from "../store/toastStore";
import DateFilter from "../components/DateFilter";

function KpiCard({
  title,
  value,
  subtext,
  icon: Icon,
  color,
  onClick,
  active,
}: {
  title: string;
  value: string;
  subtext: string;
  icon: any;
  color: string;
  onClick?: () => void;
  active?: boolean;
}) {
  return (
    <div
      onClick={onClick}
      className={`bg-white rounded-xl border p-4 md:p-5 shadow-sm transition-all ${
        onClick ? "cursor-pointer hover:shadow-md hover:border-primary/50" : ""
      } ${active ? "border-primary ring-2 ring-primary/20" : "border-neutral-300"}`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs md:text-sm text-neutral-600">{title}</p>
          <p className={`text-xl md:text-2xl font-bold mt-1 ${color}`}>
            {value}
          </p>
          <p className="text-[10px] md:text-xs text-neutral-600 mt-1">
            {subtext}
          </p>
        </div>
        <Icon size={20} className={`${color} hidden sm:block`} />
      </div>
    </div>
  );
}

const DONUT_COLORS = [
  "#059669",
  "#D97706",
  "#EA580C",
  "#DC2626",
  "#3B82F6",
  "#7C3AED",
];

export default function DashboardPage() {
  const [summary, setSummary] = useState<any>(null);
  const [trendData, setTrendData] = useState<any[]>([]);
  const [rekonsiliasi, setRekonsiliasi] = useState<any[]>([]);
  const [uangMuka, setUangMuka] = useState<any[]>([]);
  const [retur, setRetur] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateFrom, setDateFrom] = useState<string | undefined>();
  const [dateTo, setDateTo] = useState<string | undefined>();
  const [defaultMonth, setDefaultMonth] = useState<number>();
  const [defaultYear, setDefaultYear] = useState<number>();
  const [selisihFilter, setSelisihFilter] = useState<string>();
  const [pendingFilter, setPendingFilter] = useState(false);
  const navigate = useNavigate();

  const fetchData = async (df?: string, dt?: string) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (df) params.set("date_from", df);
      if (dt) params.set("date_to", dt);
      if (selisihFilter) params.set("rekonsiliasi_status", selisihFilter);
      if (pendingFilter) params.set("pending", "true");
      const q = params.toString();

      const [sum, trend, rek] = await Promise.all([
        api.get<any>("/statistik/summary" + (q ? "?" + q : "")),
        api.get<any>("/statistik/tren?granularity=day" + (q ? "&" + q : "")),
        api.get<any>("/rekonsiliasi?limit=100" + (q ? "&" + q : "")),
      ]);
      setSummary(sum);
      setTrendData(trend || []);
      setRekonsiliasi(rek?.data || []);

      const dateQuery = params.toString();
      api
        .get<any[]>("/statistik/uang-muka" + (dateQuery ? "?" + dateQuery : ""))
        .then(setUangMuka)
        .catch(() => {});
      api
        .get<any[]>("/statistik/retur" + (dateQuery ? "?" + dateQuery : ""))
        .then(setRetur)
        .catch(() => {});

      if (rek?.data?.length > 0 && rek.data[0].internal?.tanggal) {
        const d = new Date(rek.data[0].internal.tanggal);
        setDefaultMonth(d.getMonth() + 1);
        setDefaultYear(d.getFullYear());
      }
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(dateFrom, dateTo);
  }, [dateFrom, dateTo, selisihFilter, pendingFilter]);

  const handleDateFilter = (df?: string, dt?: string) => {
    setDateFrom(df);
    setDateTo(dt);
  };

  const handleExportExcel = async () => {
    try {
      const token = localStorage.getItem("tims_token");
      const API_HOST = window.location.hostname;
      const BASE = `http://${API_HOST}:3001`;
      const res = await fetch(`${BASE}/api/v1/export/excel`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ type: "all" }),
      });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "tims-export.xlsx";
      a.click();
      toast.success("Export Excel berhasil");
    } catch {
      toast.error("Export gagal");
    }
  };

  const handleDelete = async (noFaktur: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm(`Hapus faktur ${noFaktur}?`)) return;
    try {
      await api.delete(`/faktur/${noFaktur}`);
      toast.success(`Faktur ${noFaktur} berhasil dihapus`);
      setRekonsiliasi((prev) => prev.filter((r) => r.noFaktur !== noFaktur));
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  if (loading)
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <KpiCardSkeleton key={i} />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8">
            <ChartSkeleton />
          </div>
          <div className="lg:col-span-4">
            <ChartSkeleton />
          </div>
        </div>
        <TableSkeleton rows={5} cols={8} />
      </div>
    );

  const donutData = summary
    ? [
        { name: "Match", value: summary.fakturMatch },
        { name: "Selisih", value: summary.totalSelisih },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-xl md:text-2xl font-bold text-neutral-900">
          Dashboard Rekonsiliasi
        </h1>
        <div className="flex items-center gap-2 flex-wrap">
          <DateFilter
            onChange={handleDateFilter}
            defaultMonth={defaultMonth}
            defaultYear={defaultYear}
          />
          <button
            onClick={handleExportExcel}
            className="flex items-center gap-2 px-3 py-2 bg-success text-white rounded-lg text-xs font-medium hover:bg-success/90 transition-colors"
          >
            <Download size={14} /> Export Excel
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <KpiCard
          title="Total Faktur"
          value={summary?.totalFaktur || "0"}
          subtext="Internal + Coretax"
          icon={FileText}
          color="text-primary"
        />
        <KpiCard
          title="Faktur Match"
          value={summary?.fakturMatch || "0"}
          subtext={`${summary?.matchRate || 0}% dari total`}
          icon={CheckCircle}
          color="text-success"
        />
        <KpiCard
          title="Total Selisih"
          value={formatCurrency(summary?.totalEksposurSelisih)}
          subtext="Klik untuk lihat detail"
          icon={AlertTriangle}
          color="text-warning"
          onClick={() => {
            setSelisihFilter(
              "SELISIH_DPP,SELISIH_PPN,SELISIH_KEDUANYA,HANYA_INTERNAL,HANYA_CORETAX",
            );
            setPendingFilter(false);
          }}
          active={
            selisihFilter ===
            "SELISIH_DPP,SELISIH_PPN,SELISIH_KEDUANYA,HANYA_INTERNAL,HANYA_CORETAX"
          }
        />
        <KpiCard
          title="Pending Resolve"
          value={summary?.pendingResolve || "0"}
          subtext="Klik untuk lihat pending saja"
          icon={Clock}
          color="text-danger"
          onClick={() => {
            setSelisihFilter(
              "SELISIH_DPP,SELISIH_PPN,SELISIH_KEDUANYA,HANYA_INTERNAL,HANYA_CORETAX",
            );
            setPendingFilter(true);
          }}
          active={
            selisihFilter ===
            "SELISIH_DPP,SELISIH_PPN,SELISIH_KEDUANYA,HANYA_INTERNAL,HANYA_CORETAX"
          }
        />
      </div>

      {/* Filter chips */}
      {selisihFilter && (
        <div className="flex items-center gap-2">
          <span className="text-xs text-neutral-600">Filter:</span>
          <span className="inline-flex items-center gap-1 px-2 py-1 bg-primary/10 text-primary rounded-full text-xs font-medium">
            Semua Selisih
            <button
              onClick={() => {
                setSelisihFilter(undefined);
                setPendingFilter(false);
              }}
              className="ml-1 hover:text-danger"
            >
              ×
            </button>
          </span>
        </div>
      )}

      {/* Uang Muka Tracking */}
      {uangMuka.length > 0 && (
        <div className="bg-white rounded-xl border border-neutral-300 p-4 md:p-5 shadow-sm">
          <h3 className="text-base md:text-lg font-semibold text-neutral-900 mb-3">
            🏷️ Tracking Uang Muka (Keluaran)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs md:text-sm">
              <thead className="bg-neutral-50 border-b">
                <tr>
                  <th className="text-left px-3 py-2 font-medium">
                    No. Faktur
                  </th>
                  <th className="text-left px-3 py-2 font-medium">Customer</th>
                  <th className="text-left px-3 py-2 font-medium hidden sm:table-cell">
                    Nota Jual
                  </th>
                  <th className="text-right px-3 py-2 font-medium">Total UM</th>
                  <th className="text-right px-3 py-2 font-medium hidden sm:table-cell">
                    Dipotong
                  </th>
                  <th className="text-right px-3 py-2 font-medium">Sisa</th>
                  <th className="text-center px-3 py-2 font-medium">Status</th>
                  <th className="text-left px-3 py-2 font-medium hidden lg:table-cell">
                    Detail Pelunasan
                  </th>
                  <th className="text-center px-3 py-2 font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {uangMuka.map((um: any) => (
                  <tr
                    key={um.noFaktur}
                    className="border-b hover:bg-neutral-50"
                  >
                    <td className="px-3 py-2 font-mono text-[10px] md:text-xs">
                      {um.noFaktur}
                    </td>
                    <td className="px-3 py-2">{um.namaCustomer}</td>
                    <td className="px-3 py-2 font-mono text-[10px] hidden sm:table-cell">
                      {um.notaJual}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-[10px] md:text-xs">
                      {formatCurrency(um.totalUangMuka)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-[10px] md:text-xs hidden sm:table-cell">
                      {formatCurrency(um.totalDipotong)}
                    </td>
                    <td
                      className={`px-3 py-2 text-right font-mono text-[10px] md:text-xs font-medium ${um.sisa > 0 ? "text-danger" : "text-success"}`}
                    >
                      {formatCurrency(um.sisa)}
                    </td>
                    <td className="px-3 py-2 text-center">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium ${
                          um.status === "LUNAS"
                            ? "bg-success-light text-[#065F46]"
                            : um.status === "LUNAS SEBAGIAN"
                              ? "bg-orange-50 text-[#9A3412]"
                              : "bg-danger-light text-danger"
                        }`}
                      >
                        {um.status}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-[10px] hidden lg:table-cell">
                      {um.pelunasan?.length > 0
                        ? um.pelunasan.map((p: any, i: number) => (
                            <div key={i} className="mb-1">
                              <span className="font-mono">{p.notaJual}</span>:{" "}
                              <span>Nilai {formatCurrency(p.nilaiNota)}</span>{" "}
                              <span className="text-danger">
                                -DP {formatCurrency(p.dipotongDp)}
                              </span>{" "}
                              ={" "}
                              <span className="font-medium">
                                {formatCurrency(p.sisaNota)}
                              </span>
                            </div>
                          ))
                        : "-"}
                    </td>
                    <td
                      className="px-3 py-2 text-center"
                      onClick={(e: any) => e.stopPropagation()}
                    >
                      <button
                        onClick={async () => {
                          if (!confirm(`Hapus uang muka ${um.noFaktur}?`))
                            return;
                          try {
                            await api.delete(`/faktur/${um.noFaktur}`);
                            toast.success("Uang muka dihapus");
                            setUangMuka((prev: any) =>
                              prev.filter(
                                (x: any) => x.noFaktur !== um.noFaktur,
                              ),
                            );
                          } catch (err: any) {
                            toast.error(err.message);
                          }
                        }}
                        className="p-1 text-neutral-600 hover:text-danger rounded"
                        title="Hapus uang muka"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Retur Monitoring */}
      {retur.length > 0 && (
        <div className="bg-white rounded-xl border border-neutral-300 p-4 md:p-5 shadow-sm">
          <h3 className="text-base md:text-lg font-semibold text-neutral-900 mb-3">
            🔄 Monitoring Retur
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs md:text-sm">
              <thead className="bg-neutral-50 border-b">
                <tr>
                  <th className="text-left px-3 py-2 font-medium">
                    No. Faktur Asli
                  </th>
                  <th className="text-left px-3 py-2 font-medium">Customer</th>
                  <th className="text-center px-3 py-2 font-medium">Status</th>
                  <th className="text-right px-3 py-2 font-medium">
                    Nilai Awal
                  </th>
                  <th className="text-right px-3 py-2 font-medium">
                    Total Retur
                  </th>
                  <th className="text-right px-3 py-2 font-medium">
                    Setelah Retur
                  </th>
                  <th className="text-center px-3 py-2 font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {retur.map((r: any) => (
                  <tr
                    key={r.noFakturAsli}
                    className="border-b hover:bg-neutral-50"
                  >
                    <td className="px-3 py-2 font-mono text-[10px] md:text-xs">
                      {r.noFakturAsli}
                    </td>
                    <td className="px-3 py-2">{r.namaCustomer}</td>
                    <td className="px-3 py-2 text-center">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-[10px] md:text-xs">
                      {formatCurrency(r.nilaiAwal)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-[10px] md:text-xs text-danger">
                      {formatCurrency(r.totalRetur)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-[10px] md:text-xs font-medium">
                      {formatCurrency(r.nilaiSetelahRetur)}
                    </td>
                    <td
                      className="px-3 py-2 text-center"
                      onClick={(e: any) => e.stopPropagation()}
                    >
                      <button
                        onClick={async () => {
                          if (!confirm("Hapus semua faktur retur ini?")) return;
                          try {
                            for (const ret of r.retur)
                              await api.delete(`/faktur/${ret.noFaktur}`);
                            toast.success("Retur dihapus");
                            setRetur((prev: any) =>
                              prev.filter(
                                (x: any) => x.noFakturAsli !== r.noFakturAsli,
                              ),
                            );
                          } catch (err: any) {
                            toast.error(err.message);
                          }
                        }}
                        className="p-1 text-neutral-600 hover:text-danger rounded"
                        title="Hapus retur"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 bg-white rounded-xl border border-neutral-300 p-4 md:p-5 shadow-sm">
          <h3 className="text-base md:text-lg font-semibold text-neutral-900 mb-4">
            Timeline Faktur
          </h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={trendData.slice(-30)}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="period" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Legend />
              <Bar
                dataKey="total_faktur"
                fill="#1A56DB"
                name="Total"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="faktur_match"
                fill="#059669"
                name="Match"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="lg:col-span-4 bg-white rounded-xl border border-neutral-300 p-4 md:p-5 shadow-sm">
          <h3 className="text-base md:text-lg font-semibold text-neutral-900 mb-4">
            Distribusi Status
          </h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie
                data={donutData}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={4}
                dataKey="value"
              >
                {donutData.map((_, idx) => (
                  <Cell key={idx} fill={DONUT_COLORS[idx]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex justify-center gap-4 mt-2">
            <div className="flex items-center gap-1 text-xs">
              <span className="w-3 h-3 rounded-full bg-[#059669]"></span> Match
            </div>
            <div className="flex items-center gap-1 text-xs">
              <span className="w-3 h-3 rounded-full bg-[#D97706]"></span>{" "}
              Selisih
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-neutral-300 shadow-sm overflow-hidden">
        <div className="p-4 md:p-5 border-b border-neutral-300">
          <h3 className="text-base md:text-lg font-semibold text-neutral-900">
            Tabel Rekonsiliasi
          </h3>
        </div>
        <div className="overflow-x-auto -mx-4 md:mx-0">
          <table className="w-full text-xs md:text-sm">
            <thead className="bg-neutral-50 border-b border-neutral-300">
              <tr>
                <th className="text-left px-3 py-2 md:px-4 md:py-3 font-medium text-neutral-600 whitespace-nowrap">
                  No. Faktur
                </th>
                <th className="text-left px-3 py-2 md:px-4 md:py-3 font-medium text-neutral-600 whitespace-nowrap hidden lg:table-cell">
                  Ref Internal
                </th>
                <th className="text-left px-3 py-2 md:px-4 md:py-3 font-medium text-neutral-600 whitespace-nowrap hidden lg:table-cell">
                  Ref Coretax
                </th>
                <th className="text-left px-3 py-2 md:px-4 md:py-3 font-medium text-neutral-600 whitespace-nowrap hidden sm:table-cell">
                  Customer
                </th>
                <th className="text-left px-3 py-2 md:px-4 md:py-3 font-medium text-neutral-600 whitespace-nowrap hidden md:table-cell">
                  Tanggal
                </th>
                <th className="text-right px-3 py-2 md:px-4 md:py-3 font-medium text-neutral-600 whitespace-nowrap">
                  DPP Int
                </th>
                <th className="text-right px-3 py-2 md:px-4 md:py-3 font-medium text-neutral-600 whitespace-nowrap hidden lg:table-cell">
                  DPP Core
                </th>
                <th className="text-right px-3 py-2 md:px-4 md:py-3 font-medium text-neutral-600 whitespace-nowrap">
                  Selisih
                </th>
                <th className="text-center px-3 py-2 md:px-4 md:py-3 font-medium text-neutral-600 whitespace-nowrap">
                  Status
                </th>
                <th className="text-center px-3 py-2 md:px-4 md:py-3 font-medium text-neutral-600 whitespace-nowrap">
                  Rekon
                </th>
                <th className="text-center px-3 py-2 md:px-4 md:py-3 font-medium text-neutral-600 whitespace-nowrap">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody>
              {rekonsiliasi.map((r: any) => (
                <tr
                  key={r.id}
                  className={`border-b border-neutral-200 hover:bg-neutral-50 cursor-pointer ${Number(r.selisihTotal || 0) !== 0 ? "bg-yellow-50" : ""}`}
                  onClick={() => navigate(`/faktur/${r.noFaktur}`)}
                >
                  <td className="px-3 py-2 md:px-4 md:py-3 font-mono text-[10px] md:text-xs whitespace-nowrap">
                    {r.noFaktur}
                  </td>
                  <td className="px-3 py-2 md:px-4 md:py-3 font-mono text-[10px] md:text-xs hidden lg:table-cell whitespace-nowrap">
                    {r.internal?.notaJual || "-"}
                  </td>
                  <td className="px-3 py-2 md:px-4 md:py-3 font-mono text-[10px] md:text-xs hidden lg:table-cell whitespace-nowrap">
                    {r.coretax?.referensi || "-"}
                  </td>
                  <td className="px-3 py-2 md:px-4 md:py-3 hidden sm:table-cell">
                    {r.internal?.namaCustomer || "-"}
                  </td>
                  <td className="px-3 py-2 md:px-4 md:py-3 text-[10px] md:text-xs hidden md:table-cell whitespace-nowrap">
                    {r.internal?.tanggal
                      ? new Date(r.internal.tanggal).toLocaleDateString("id-ID")
                      : "-"}
                  </td>
                  <td className="px-3 py-2 md:px-4 md:py-3 text-right font-mono text-[10px] md:text-xs whitespace-nowrap">
                    {formatCurrency(r.internal?.dpp)}
                  </td>
                  <td className="px-3 py-2 md:px-4 md:py-3 text-right font-mono text-[10px] md:text-xs hidden lg:table-cell whitespace-nowrap">
                    {formatCurrency(r.coretax?.subtotal)}
                  </td>
                  <td
                    className={`px-3 py-2 md:px-4 md:py-3 text-right font-mono text-[10px] md:text-xs whitespace-nowrap ${selisihColor(r.selisihTotal)}`}
                  >
                    {formatCurrency(r.selisihTotal)}
                  </td>
                  <td className="px-3 py-2 md:px-4 md:py-3 text-center">
                    <StatusBadge status={r.internal?.status} />
                  </td>
                  <td className="px-3 py-2 md:px-4 md:py-3 text-center">
                    <StatusBadge status={r.statusRekonsiliasi} />
                  </td>
                  <td
                    className="px-3 py-2 md:px-4 md:py-3 text-center"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      onClick={(e) => handleDelete(r.noFaktur, e)}
                      className="p-1 text-neutral-600 hover:text-danger rounded hover:bg-danger-light transition-colors"
                      title="Hapus faktur"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
