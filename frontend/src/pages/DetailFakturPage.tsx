import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Flag, CheckCircle, Download, Trash2 } from "lucide-react";
import { api } from "../lib/api";
import {
  StatusBadge,
  formatCurrency,
  formatDate,
  selisihColor,
} from "../lib/utils";
import { toast } from "../store/toastStore";

const TIMELINE_ICONS: Record<string, string> = {
  FAKTUR_DIUPLOAD_INTERNAL: "📤",
  FAKTUR_DIUPLOAD_CORETAX: "☁️",
  REKONSILIASI_DILAKUKAN: "🔄",
  SELISIH_TERDETEKSI: "⚠️",
  FAKTUR_DIFLAG: "🚩",
  CATATAN_DITAMBAHKAN: "💬",
  REKONSILIASI_DIRESOLVE: "✅",
  DATA_DIUPDATE: "✏️",
};

export default function DetailFakturPage() {
  const { noFaktur } = useParams();
  const navigate = useNavigate();
  const [detail, setDetail] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<any>(`/faktur/${noFaktur}`)
      .then(setDetail)
      .catch(() => toast.error("Gagal memuat detail"))
      .finally(() => setLoading(false));
  }, [noFaktur]);

  const handleFlag = async () => {
    try {
      await api.patch(`/rekonsiliasi/${detail.id}/flag`, {
        catatan: "Di-flag dari detail faktur",
      });
      toast.success("Faktur berhasil di-flag");
      setTimeout(() => window.location.reload(), 500);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleResolve = async () => {
    try {
      await api.patch(`/rekonsiliasi/${detail.id}/resolve`, {
        catatan: "Di-resolve dari detail faktur",
      });
      toast.success("Rekonsiliasi di-resolve");
      setTimeout(() => window.location.reload(), 500);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleExportPdf = async () => {
    try {
      const token = localStorage.getItem("tims_token");
      const res = await fetch("http://localhost:3001/api/v1/export/pdf", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ no_faktur: noFaktur }),
      });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `faktur-${noFaktur}.pdf`;
      a.click();
      toast.success("PDF berhasil diunduh");
    } catch {
      toast.error("Export PDF gagal");
    }
  };

  const handleDelete = async () => {
    if (!confirm(`Hapus faktur ${noFaktur}?`)) return;
    try {
      await api.delete(`/faktur/${noFaktur}`);
      toast.success(`Faktur ${noFaktur} berhasil dihapus`);
      navigate("/");
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  if (loading)
    return (
      <div className="flex items-center justify-center h-64 text-neutral-600">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent" />
      </div>
    );
  if (!detail)
    return (
      <div className="text-center py-12 text-neutral-600">
        Faktur tidak ditemukan
      </div>
    );

  const i = detail.internal,
    c = detail.coretax;

  // Tentukan nama & NPWP yang dibandingkan berdasarkan status
  const isKeluaran = i?.status === "KELUARAN";
  const coretaxNama = isKeluaran ? c?.pembeli : c?.penjual;
  const coretaxNpwp = isKeluaran ? c?.npwpPembeli : c?.npwpPenjual;
  const labelNama = isKeluaran ? "Pembeli (Coretax)" : "Penjual (Coretax)";
  const labelNpwp = isKeluaran ? "NPWP Pembeli" : "NPWP Penjual";

  return (
    <div className="space-y-6">
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-sm text-neutral-600 hover:text-neutral-900"
      >
        <ArrowLeft size={16} /> Kembali
      </button>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-neutral-900 font-mono break-all">
            {detail.noFaktur}
          </h1>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <StatusBadge status={detail.statusRekonsiliasi} />
            {i && <StatusBadge status={i.status} />}
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={handleExportPdf}
            className="flex items-center gap-1 px-3 py-1.5 border border-neutral-300 rounded-lg text-xs hover:bg-neutral-50"
          >
            <Download size={14} /> PDF
          </button>
          {!detail.flaggedAt && (
            <button
              onClick={handleFlag}
              className="flex items-center gap-1 px-3 py-1.5 bg-orange-50 text-orange-700 border border-orange-200 rounded-lg text-xs font-medium hover:bg-orange-100"
            >
              <Flag size={14} /> Flag
            </button>
          )}
          {!detail.resolvedAt && detail.statusRekonsiliasi !== "MATCH" && (
            <button
              onClick={handleResolve}
              className="flex items-center gap-1 px-3 py-1.5 bg-green-50 text-green-700 border border-green-200 rounded-lg text-xs font-medium hover:bg-green-100"
            >
              <CheckCircle size={14} /> Resolve
            </button>
          )}
          <button
            onClick={handleDelete}
            className="flex items-center gap-1 px-3 py-1.5 bg-danger-light text-danger border border-danger/20 rounded-lg text-xs font-medium hover:bg-danger/10"
          >
            <Trash2 size={14} /> Hapus
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-neutral-300 p-4 md:p-5 shadow-sm">
          <h3 className="text-base md:text-lg font-semibold mb-4">
            Perbandingan Data
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs md:text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2">Field</th>
                  <th className="text-right py-2">Internal</th>
                  <th className="text-right py-2">Coretax</th>
                  <th className="text-right py-2">Selisih</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ["No. Faktur", i?.noFaktur, c?.noFaktur, null],
                  ["Tanggal", formatDate(i?.tanggal), c?.tanggal, null],
                  ["Nama Internal", i?.namaCustomer, "", null],
                  [labelNama, coretaxNama || "-", "", null],
                  ["NPWP Internal", i?.npwp, "", null],
                  [labelNpwp, coretaxNpwp || "-", "", null],
                  [
                    "DPP",
                    formatCurrency(i?.dpp),
                    formatCurrency(c?.subtotal),
                    formatCurrency(detail.selisihDpp),
                  ],
                  [
                    "PPN",
                    formatCurrency(i?.ppn),
                    formatCurrency(c?.ppn11),
                    formatCurrency(detail.selisihPpn),
                  ],
                  [
                    "Total",
                    formatCurrency(i?.dppPpn),
                    formatCurrency(c?.totalDppPpn),
                    formatCurrency(detail.selisihTotal),
                  ],
                ].map(([label, v1, v2, selisih], idx) => {
                  const selisihNum =
                    idx === 6
                      ? Number(detail.selisihDpp)
                      : idx === 7
                        ? Number(detail.selisihPpn)
                        : idx === 8
                          ? Number(detail.selisihTotal)
                          : 0;
                  return (
                    <tr key={idx} className="border-b">
                      <td className="py-2 font-medium">{label}</td>
                      <td className="py-2 text-right font-mono text-[10px] md:text-xs break-all max-w-[120px]">
                        {v1 || "-"}
                      </td>
                      <td className="py-2 text-right font-mono text-[10px] md:text-xs break-all max-w-[120px]">
                        {v2 || "-"}
                      </td>
                      <td
                        className={`py-2 text-right font-mono text-[10px] md:text-xs ${selisihColor(selisihNum)}`}
                      >
                        {selisih || "-"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-neutral-300 p-4 md:p-5 shadow-sm">
          <h3 className="text-base md:text-lg font-semibold mb-4">
            Timeline Aktivitas
          </h3>
          <div className="space-y-0 max-h-[400px] overflow-y-auto">
            {detail.timeline?.map((t: any, idx: number) => (
              <div
                key={idx}
                className="relative pl-6 pb-4 border-l-2 border-neutral-200 last:border-l-0"
              >
                <div className="absolute left-[-9px] top-0 w-4 h-4 rounded-full bg-white border-2 border-neutral-300 flex items-center justify-center text-[10px]">
                  {TIMELINE_ICONS[t.eventType] || "•"}
                </div>
                <p className="text-xs text-neutral-900">
                  {t.deskripsi || t.eventType}
                </p>
                <p className="text-[10px] text-neutral-600 mt-0.5">
                  {new Date(t.createdAt).toLocaleString("id-ID")}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
