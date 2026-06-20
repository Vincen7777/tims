import { useState, useCallback } from "react";
import {
  FileSpreadsheet,
  CheckCircle,
  AlertCircle,
  Download,
} from "lucide-react";
import { toast } from "../store/toastStore";

export default function UploadPage() {
  const [internalFile, setInternalFile] = useState<File | null>(null);
  const [coretaxFile, setCoretaxFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<any>(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<any>(null);

  const handleDrop = useCallback(
    (e: React.DragEvent, setter: (f: File | null) => void) => {
      e.preventDefault();
      const file = e.dataTransfer.files[0];
      if (
        file &&
        (file.name.endsWith(".xlsx") ||
          file.name.endsWith(".xls") ||
          file.name.endsWith(".csv"))
      )
        setter(file);
    },
    [],
  );

  const handlePreview = async () => {
    if (!internalFile && !coretaxFile) return;
    setUploading(true);
    try {
      const formData = new FormData();
      if (internalFile) formData.append("file_internal", internalFile);
      if (coretaxFile) formData.append("file_coretax", coretaxFile);
      formData.append(
        "batch_name",
        `Upload ${new Date().toLocaleDateString("id-ID")}`,
      );
      const BASE = `http://${window.location.hostname}:3001`;
      const res = await fetch(`${BASE}/api/v1/faktur/upload`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("tims_token")}`,
        },
        body: formData,
      }).then((r) => r.json());
      setPreview(res);
      toast.success("Validasi selesai");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleConfirm = async () => {
    if (!internalFile && !coretaxFile) return;
    setUploading(true);
    try {
      const formData = new FormData();
      if (internalFile) formData.append("file_internal", internalFile);
      if (coretaxFile) formData.append("file_coretax", coretaxFile);
      formData.append(
        "batch_name",
        `Upload ${new Date().toLocaleDateString("id-ID")}`,
      );
      const BASE = `http://${window.location.hostname}:3001`;
      const res = await fetch(`${BASE}/api/v1/faktur/upload/confirm`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("tims_token")}`,
        },
        body: formData,
      }).then((r) => r.json());
      setResult(res);
      setPreview(null);
      setInternalFile(null);
      setCoretaxFile(null);
      toast.success("Upload berhasil!");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-xl md:text-2xl font-bold text-neutral-900">
          Upload Faktur
        </h1>
        <div className="flex gap-2">
          {[
            { label: "Template Internal", type: "internal" },
            { label: "Template Coretax", type: "coretax" },
          ].map(({ label, type }) => (
            <button
              key={type}
              onClick={async () => {
                try {
                  const token = localStorage.getItem("tims_token");
                  if (!token) {
                    toast.error("Silakan login ulang");
                    return;
                  }
                  const BASE = `http://${window.location.hostname}:3001`;
                  const res = await fetch(
                    `${BASE}/api/v1/export/template/${type}`,
                    { headers: { Authorization: `Bearer ${token}` } },
                  );
                  if (res.status === 401) {
                    toast.error("Sesi berakhir, silakan login ulang");
                    return;
                  }
                  if (!res.ok) {
                    const e = await res.json().catch(() => ({}));
                    toast.error(e.error || `Error ${res.status}`);
                    return;
                  }
                  const blob = await res.blob();
                  const url = window.URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = `Template_Faktur_${type === "internal" ? "Internal" : "Coretax"}.xlsx`;
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                  window.URL.revokeObjectURL(url);
                  toast.success(
                    `Template ${type === "internal" ? "Internal" : "Coretax"} diunduh`,
                  );
                } catch (err: any) {
                  toast.error(err.message || "Gagal mengunduh template");
                }
              }}
              className="flex items-center gap-1 px-3 py-1.5 border border-neutral-300 rounded-lg text-xs hover:bg-neutral-50"
            >
              <Download size={14} /> {label}
            </button>
          ))}
        </div>
      </div>

      {!preview && !result ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              {
                label: "Faktur Internal",
                file: internalFile,
                setter: setInternalFile,
              },
              {
                label: "Faktur Coretax",
                file: coretaxFile,
                setter: setCoretaxFile,
              },
            ].map(({ label, file, setter }) => (
              <div
                key={label}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => handleDrop(e, setter)}
                className="border-2 border-dashed border-neutral-300 rounded-xl p-6 md:p-8 text-center hover:border-primary/50 transition-colors cursor-pointer"
                onClick={() =>
                  document.getElementById(`file-${label}`)?.click()
                }
              >
                <input
                  id={`file-${label}`}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={(e) => setter(e.target.files?.[0] || null)}
                />
                {file ? (
                  <div className="space-y-2">
                    <CheckCircle size={32} className="mx-auto text-success" />
                    <p className="text-sm font-medium break-all">{file.name}</p>
                    <p className="text-xs text-neutral-600">
                      {(file.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <FileSpreadsheet
                      size={32}
                      className="mx-auto text-neutral-600"
                    />
                    <p className="text-sm font-medium">{label}</p>
                    <p className="text-xs text-neutral-600">
                      Drag & drop atau klik
                    </p>
                    <p className="text-xs text-neutral-600">
                      .xlsx, .xls, .csv (max 10 MB)
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
          <button
            onClick={handlePreview}
            disabled={(!internalFile && !coretaxFile) || uploading}
            className="px-6 py-2.5 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary-dark disabled:opacity-50 transition-colors"
          >
            {uploading ? "Memproses..." : "Validasi & Preview"}
          </button>
        </>
      ) : preview ? (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-neutral-300 p-4 md:p-5 shadow-sm">
            <h3 className="text-lg font-semibold mb-4">Preview Upload</h3>
            {["internal", "coretax"].map((type) => {
              const p = preview[type];
              if (!p) return null;
              return (
                <div key={type} className="mb-4">
                  <div className="flex items-center gap-2 mb-2">
                    {p.isValid ? (
                      <CheckCircle size={16} className="text-success" />
                    ) : (
                      <AlertCircle size={16} className="text-danger" />
                    )}
                    <span className="font-medium text-sm">
                      {type === "internal"
                        ? "Faktur Internal"
                        : "Faktur Coretax"}
                      : {p.fileName}
                    </span>
                    <span className="text-xs text-neutral-600">
                      ({p.rowCount} baris)
                    </span>
                  </div>
                  {p.missingColumns?.length > 0 && (
                    <p className="text-xs text-danger ml-6">
                      Kolom tidak ditemukan: {p.missingColumns.join(", ")}
                    </p>
                  )}
                  {p.preview?.length > 0 && (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs mt-2 border border-neutral-200 rounded">
                        <thead className="bg-neutral-50">
                          <tr>
                            {Object.keys(p.preview[0] || {})
                              .slice(0, 6)
                              .map((h: string) => (
                                <th
                                  key={h}
                                  className="px-2 py-1 text-left whitespace-nowrap"
                                >
                                  {h}
                                </th>
                              ))}
                          </tr>
                        </thead>
                        <tbody>
                          {p.preview.map((row: any, i: number) => (
                            <tr key={i} className="border-t">
                              {Object.values(row)
                                .slice(0, 6)
                                .map((v: any, j: number) => (
                                  <td
                                    key={j}
                                    className="px-2 py-1 whitespace-nowrap"
                                  >
                                    {String(v || "")}
                                  </td>
                                ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => setPreview(null)}
              className="px-6 py-2.5 border border-neutral-300 rounded-lg text-sm"
            >
              Batal
            </button>
            <button
              onClick={handleConfirm}
              disabled={uploading}
              className="px-6 py-2.5 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary-dark disabled:opacity-50"
            >
              {uploading ? "Menyimpan..." : "Konfirmasi Upload & Rekonsiliasi"}
            </button>
          </div>
        </div>
      ) : result ? (
        <div className="bg-success-light border border-success/20 rounded-xl p-6 text-center">
          <CheckCircle size={48} className="mx-auto text-success mb-3" />
          <h3 className="text-lg font-semibold text-success mb-2">
            Upload Berhasil!
          </h3>
          <p className="text-sm text-neutral-600">
            Batch: {result.batch?.nama}
          </p>
          <p className="text-sm text-neutral-600">
            Internal: {result.batch?.internalCount} · Coretax:{" "}
            {result.batch?.coretaxCount}
          </p>
          <button
            onClick={() => setResult(null)}
            className="mt-4 px-6 py-2 bg-primary text-white rounded-lg text-sm"
          >
            Upload Lagi
          </button>
        </div>
      ) : null}
    </div>
  );
}
