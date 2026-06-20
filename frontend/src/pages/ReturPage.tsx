import { useState, useCallback } from "react";
import { CheckCircle, AlertCircle, Download, RotateCcw } from "lucide-react";
import { toast } from "../store/toastStore";

export default function ReturPage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<any>(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<any>(null);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (
      f &&
      (f.name.endsWith(".xlsx") ||
        f.name.endsWith(".xls") ||
        f.name.endsWith(".csv"))
    )
      setFile(f);
  }, []);

  const handlePreview = async () => {
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file_internal", file);
      formData.append(
        "batch_name",
        `Retur ${new Date().toLocaleDateString("id-ID")}`,
      );
      const res = await fetch("http://localhost:3001/api/v1/faktur/upload", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("tims_token")}`,
        },
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Upload gagal");
        return;
      }
      setPreview(json);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleConfirm = async () => {
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file_internal", file);
      formData.append(
        "batch_name",
        `Retur ${new Date().toLocaleDateString("id-ID")}`,
      );
      const res = await fetch(
        "http://localhost:3001/api/v1/faktur/upload/confirm",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${localStorage.getItem("tims_token")}`,
          },
          body: formData,
        },
      );
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Upload gagal");
        return;
      }
      setResult(json);
      setPreview(null);
      setFile(null);
      toast.success("Retur berhasil diupload!");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDownloadTemplate = async (type: string) => {
    try {
      const token = localStorage.getItem("tims_token");
      const res = await fetch(
        `http://localhost:3001/api/v1/export/template/${type}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      if (!res.ok) throw new Error("Gagal");
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Template_Retur_${type === "retur-penjualan" ? "Penjualan" : "Pembelian"}.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      toast.success("Template diunduh");
    } catch {
      toast.error("Gagal");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-xl md:text-2xl font-bold text-neutral-900">
          Upload Retur
        </h1>
        <div className="flex gap-2">
          {[
            { label: "Template Retur Penjualan", type: "retur-penjualan" },
            { label: "Template Retur Pembelian", type: "retur-pembelian" },
          ].map(({ label, type }) => (
            <button
              key={type}
              onClick={() => handleDownloadTemplate(type)}
              className="flex items-center gap-1 px-3 py-1.5 border border-neutral-300 rounded-lg text-xs hover:bg-neutral-50"
            >
              <Download size={14} /> {label}
            </button>
          ))}
        </div>
      </div>

      {!preview && !result ? (
        <>
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            className="border-2 border-dashed border-neutral-300 rounded-xl p-8 md:p-12 text-center hover:border-primary/50 transition-colors cursor-pointer"
            onClick={() => document.getElementById("file-retur")?.click()}
          >
            <input
              id="file-retur"
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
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
                <RotateCcw size={40} className="mx-auto text-neutral-600" />
                <p className="text-sm font-medium">Upload File Retur</p>
                <p className="text-xs text-neutral-600">
                  Drag & drop atau klik
                </p>
                <p className="text-xs text-neutral-600">
                  .xlsx, .xls, .csv (max 10 MB)
                </p>
              </div>
            )}
          </div>
          <button
            onClick={handlePreview}
            disabled={!file || uploading}
            className="px-6 py-2.5 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary-dark disabled:opacity-50"
          >
            {uploading ? "Memproses..." : "Validasi & Preview"}
          </button>
        </>
      ) : preview ? (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-neutral-300 p-4 md:p-5 shadow-sm">
            <h3 className="text-lg font-semibold mb-4">Preview Retur</h3>
            {preview.internal && (
              <div>
                <div className="flex items-center gap-2 mb-2">
                  {preview.internal.isValid ? (
                    <CheckCircle size={16} className="text-success" />
                  ) : (
                    <AlertCircle size={16} className="text-danger" />
                  )}
                  <span className="font-medium text-sm">
                    {preview.internal.fileName}
                  </span>
                  <span className="text-xs text-neutral-600">
                    ({preview.internal.rowCount} baris)
                  </span>
                </div>
                {preview.internal.preview?.length > 0 && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs mt-2 border border-neutral-200 rounded">
                      <thead className="bg-neutral-50">
                        <tr>
                          {Object.keys(preview.internal.preview[0] || {})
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
                        {preview.internal.preview.map((row: any, i: number) => (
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
            )}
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
              {uploading ? "Menyimpan..." : "Konfirmasi Upload Retur"}
            </button>
          </div>
        </div>
      ) : result ? (
        <div className="bg-success-light border border-success/20 rounded-xl p-6 text-center">
          <CheckCircle size={48} className="mx-auto text-success mb-3" />
          <h3 className="text-lg font-semibold text-success mb-2">
            Retur Berhasil!
          </h3>
          <p className="text-sm text-neutral-600">
            Batch: {result.batch?.nama}
          </p>
          <p className="text-sm text-neutral-600">
            {result.batch?.total} data retur diupload
          </p>
          {result.errors?.length > 0 && (
            <p className="text-xs text-danger mt-2">
              {result.errors.join(", ")}
            </p>
          )}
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
