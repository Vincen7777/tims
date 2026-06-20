export const STATUS_COLORS: Record<
  string,
  { bg: string; text: string; border: string; label: string }
> = {
  MATCH: {
    bg: "bg-success-light",
    text: "text-[#065F46]",
    border: "border-[#A7F3D0]",
    label: "✓ Match",
  },
  SELISIH_DPP: {
    bg: "bg-warning-light",
    text: "text-[#92400E]",
    border: "border-[#FDE68A]",
    label: "⚠ Selisih DPP",
  },
  SELISIH_PPN: {
    bg: "bg-orange-50",
    text: "text-[#9A3412]",
    border: "border-[#FDBA74]",
    label: "⚠ Selisih PPN",
  },
  SELISIH_KEDUANYA: {
    bg: "bg-danger-light",
    text: "text-[#991B1B]",
    border: "border-[#FECACA]",
    label: "✕ Selisih DPP+PPN",
  },
  HANYA_INTERNAL: {
    bg: "bg-blue-light",
    text: "text-[#1E40AF]",
    border: "border-[#BFDBFE]",
    label: "→ Hanya Internal",
  },
  HANYA_CORETAX: {
    bg: "bg-info-light",
    text: "text-[#4C1D95]",
    border: "border-[#DDD6FE]",
    label: "← Hanya Coretax",
  },
  KELUARAN: {
    bg: "bg-blue-light",
    text: "text-[#1E40AF]",
    border: "border-[#BFDBFE]",
    label: "↑ Keluaran",
  },
  MASUKAN: {
    bg: "bg-green-50",
    text: "text-[#14532D]",
    border: "border-[#BBF7D0]",
    label: "↓ Masukan",
  },
};

export function StatusBadge({ status }: { status: string }) {
  const colors = STATUS_COLORS[status] || {
    bg: "bg-neutral-100",
    text: "text-neutral-600",
    border: "border-neutral-300",
    label: status,
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${colors.bg} ${colors.text} ${colors.border}`}
    >
      {colors.label}
    </span>
  );
}

export function formatCurrency(value: number | null | undefined): string {
  if (value == null) return "Rp 0";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatDate(date: string | Date | null): string {
  if (!date) return "-";
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function selisihColor(value: number | null | undefined): string {
  const v = Math.abs(Number(value || 0));
  if (v <= 0.01) return "text-success";
  if (v < 1000) return "text-warning font-medium";
  return "text-danger font-medium";
}
