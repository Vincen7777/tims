import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";
import { api } from "../lib/api";
import { formatCurrency, StatusBadge } from "../lib/utils";
import { toast } from "../store/toastStore";
import DateFilter from "../components/DateFilter";

export default function RekapPage() {
  const [tab, setTab] = useState<"customer" | "supplier">("customer");
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateFrom, setDateFrom] = useState<string | undefined>();
  const [dateTo, setDateTo] = useState<string | undefined>();
  const [drillDown, setDrillDown] = useState<any[]>([]);
  const [drillDownName, setDrillDownName] = useState("");
  const [drillSearch, setDrillSearch] = useState("");

  const fetchData = async (df?: string, dt?: string) => {
    setLoading(true);
    const params = new URLSearchParams();
    if (df) params.set("date_from", df);
    if (dt) params.set("date_to", dt);
    const q = params.toString();
    api
      .get<any[]>(`/rekap/${tab}` + (q ? "?" + q : ""))
      .then(setData)
      .catch(() => toast.error("Gagal memuat rekap"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchData(dateFrom, dateTo);
  }, [tab, dateFrom, dateTo]);

  const summary = {
    total: data.length,
    totalNilai: data.reduce((s, d) => s + (d.totalDppPpn || 0), 0),
    top: data[0],
    topSelisih: [...data].sort(
      (a, b) => (b.fakturBermasalah || 0) - (a.fakturBermasalah || 0),
    )[0],
  };

  const handleExport = async () => {
    try {
      const token = localStorage.getItem("tims_token");
      const res = await fetch("http://localhost:3001/api/v1/export/excel", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ type: tab }),
      });
      const blob = await res.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `tims-${tab}.xlsx`;
      a.click();
      toast.success("Export berhasil");
    } catch {
      toast.error("Export gagal");
    }
  };

  const handleDrillDown = async (npwp: string, nama: string) => {
    setDrillDownName(nama);
    try {
      const params = new URLSearchParams();
      if (dateFrom) params.set("date_from", dateFrom);
      if (dateTo) params.set("date_to", dateTo);
      const q = params.toString();
      const res = await api.get<any[]>(
        `/rekap/detail/${npwp}` + (q ? "?" + q : ""),
      );
      setDrillDown(res);
    } catch {
      toast.error("Gagal memuat detail");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-xl md:text-2xl font-bold text-neutral-900">
          Rekap {tab === "customer" ? "Customer" : "Supplier"}
        </h1>
        <button
          onClick={handleExport}
          className="flex items-center gap-2 px-3 py-2 bg-success text-white rounded-lg text-xs font-medium"
        >
          <Download size={14} /> Export
        </button>
      </div>

      <DateFilter
        onChange={(df, dt) => {
          setDateFrom(df);
          setDateTo(dt);
        }}
      />

      <div className="flex gap-2">
        {(["customer", "supplier"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${tab === t ? "bg-primary text-white" : "bg-white border border-neutral-300 text-neutral-600"}`}
          >
            {t === "customer" ? "Customer (Keluaran)" : "Supplier (Masukan)"}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        {[
          {
            title: `Total ${tab === "customer" ? "Customer" : "Supplier"}`,
            value: summary.total,
            sub: "unik",
          },
          {
            title: "Total Nilai Transaksi",
            value: formatCurrency(summary.totalNilai),
            sub: "DPP + PPN",
          },
          {
            title: "Terbesar",
            value: summary.top?.namaCustomer || "-",
            sub: formatCurrency(summary.top?.totalDppPpn),
          },
          {
            title: "Bermasalah",
            value:
              (summary.topSelisih?.fakturBermasalah || 0) > 0
                ? summary.topSelisih?.namaCustomer || "-"
                : "-",
            sub:
              (summary.topSelisih?.fakturBermasalah || 0) > 0
                ? `${summary.topSelisih?.fakturBermasalah} faktur`
                : "Tidak ada",
          },
        ].map((card, i) => (
          <div
            key={i}
            className="bg-white rounded-xl border border-neutral-300 p-4 shadow-sm"
          >
            <p className="text-xs md:text-sm text-neutral-600">{card.title}</p>
            <p className="text-base md:text-lg font-bold mt-1 text-neutral-900 truncate">
              {card.value}
            </p>
            <p className="text-[10px] md:text-xs text-neutral-600 mt-1">
              {card.sub}
            </p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-neutral-300 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs md:text-sm">
            <thead className="bg-neutral-50 border-b border-neutral-300">
              <tr>
                <th className="text-left px-3 py-2 md:px-4 md:py-3 font-medium">
                  Nama
                </th>
                <th className="text-left px-3 py-2 md:px-4 md:py-3 font-medium hidden sm:table-cell">
                  NPWP
                </th>
                <th className="text-right px-3 py-2 md:px-4 md:py-3 font-medium">
                  Jml
                </th>
                <th className="text-right px-3 py-2 md:px-4 md:py-3 font-medium hidden md:table-cell">
                  DPP
                </th>
                <th className="text-right px-3 py-2 md:px-4 md:py-3 font-medium hidden md:table-cell">
                  PPN
                </th>
                <th className="text-right px-3 py-2 md:px-4 md:py-3 font-medium">
                  DPP+PPN
                </th>
                <th className="text-center px-3 py-2 md:px-4 md:py-3 font-medium">
                  Match
                </th>
                <th className="text-center px-3 py-2 md:px-4 md:py-3 font-medium">
                  ⚠
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-neutral-600">
                    Memuat...
                  </td>
                </tr>
              ) : (
                data.map((d, i) => (
                  <tr
                    key={i}
                    className="border-b border-neutral-200 hover:bg-neutral-50"
                  >
                    <td className="px-3 py-2 md:px-4 md:py-3 font-medium text-xs md:text-sm">
                      <button
                        onClick={() => handleDrillDown(d.npwp, d.namaCustomer)}
                        className="text-primary hover:underline text-left"
                      >
                        {d.namaCustomer}
                      </button>
                    </td>
                    <td className="px-3 py-2 md:px-4 md:py-3 font-mono text-[10px] hidden sm:table-cell">
                      {d.npwp}
                    </td>
                    <td className="px-3 py-2 md:px-4 md:py-3 text-right">
                      {d.jumlahFaktur}
                    </td>
                    <td className="px-3 py-2 md:px-4 md:py-3 text-right font-mono text-[10px] hidden md:table-cell">
                      {formatCurrency(d.totalDpp)}
                    </td>
                    <td className="px-3 py-2 md:px-4 md:py-3 text-right font-mono text-[10px] hidden md:table-cell">
                      {formatCurrency(d.totalPpn)}
                    </td>
                    <td className="px-3 py-2 md:px-4 md:py-3 text-right font-mono text-[10px] md:text-xs font-medium">
                      {formatCurrency(d.totalDppPpn)}
                    </td>
                    <td className="px-3 py-2 md:px-4 md:py-3 text-center">
                      <span className="text-success font-medium">
                        {d.fakturMatch}
                      </span>
                    </td>
                    <td className="px-3 py-2 md:px-4 md:py-3 text-center">
                      {d.fakturBermasalah > 0 ? (
                        <span className="text-danger font-medium">
                          {d.fakturBermasalah}
                        </span>
                      ) : (
                        <span className="text-neutral-600">0</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Drill-down Modal */}
      {drillDown.length > 0 && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl max-h-[80vh] overflow-auto">
            <div className="flex items-center justify-between p-5 border-b sticky top-0 bg-white">
              <div>
                <h3 className="text-lg font-semibold">{drillDownName}</h3>
                <p className="text-xs text-neutral-600">
                  {
                    drillDown.filter(
                      (f: any) =>
                        !drillSearch ||
                        f.noFaktur.includes(drillSearch) ||
                        (f.notaJual || "").includes(drillSearch),
                    ).length
                  }{" "}
                  faktur
                </p>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="text"
                  placeholder="Cari no. faktur, nota..."
                  value={drillSearch}
                  onChange={(e) => setDrillSearch(e.target.value)}
                  className="px-3 py-1.5 border border-neutral-300 rounded-lg text-xs w-44 focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
                <button
                  onClick={() => {
                    setDrillDown([]);
                    setDrillDownName("");
                    setDrillSearch("");
                  }}
                  className="p-1 hover:bg-neutral-100 rounded"
                >
                  <X size={20} />
                </button>
              </div>
            </div>
            <div className="p-5">
              <table className="w-full text-xs md:text-sm">
                <thead className="bg-neutral-50 border-b">
                  <tr>
                    <th className="text-left px-3 py-2 font-medium">
                      No. Faktur
                    </th>
                    <th className="text-left px-3 py-2 font-medium hidden md:table-cell">
                      Tanggal
                    </th>
                    <th className="text-right px-3 py-2 font-medium">DPP</th>
                    <th className="text-right px-3 py-2 font-medium hidden sm:table-cell">
                      PPN
                    </th>
                    <th className="text-right px-3 py-2 font-medium">
                      DPP+PPN
                    </th>
                    <th className="text-left px-3 py-2 font-medium hidden lg:table-cell">
                      Nota
                    </th>
                    <th className="text-center px-3 py-2 font-medium">
                      Status
                    </th>
                    <th className="text-center px-3 py-2 font-medium">Rekon</th>
                  </tr>
                </thead>
                <tbody>
                  {drillDown
                    .filter(
                      (f: any) =>
                        !drillSearch ||
                        f.noFaktur.includes(drillSearch) ||
                        (f.notaJual || "").includes(drillSearch),
                    )
                    .map((f: any) => (
                      <tr
                        key={f.noFaktur}
                        className="border-b hover:bg-neutral-50"
                      >
                        <td className="px-3 py-2 font-mono text-[10px] md:text-xs">
                          {f.noFaktur}
                        </td>
                        <td className="px-3 py-2 text-[10px] hidden md:table-cell">
                          {f.tanggal
                            ? new Date(f.tanggal).toLocaleDateString("id-ID")
                            : "-"}
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-[10px] md:text-xs">
                          {formatCurrency(f.dpp)}
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-[10px] hidden sm:table-cell">
                          {formatCurrency(f.ppn)}
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-[10px] md:text-xs">
                          {formatCurrency(f.dppPpn)}
                        </td>
                        <td className="px-3 py-2 font-mono text-[10px] hidden lg:table-cell">
                          {f.notaJual || "-"}
                        </td>
                        <td className="px-3 py-2 text-center">
                          <StatusBadge status={f.status} />
                        </td>
                        <td className="px-3 py-2 text-center">
                          {f.statusRekonsiliasi ? (
                            <StatusBadge status={f.statusRekonsiliasi} />
                          ) : (
                            "-"
                          )}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
