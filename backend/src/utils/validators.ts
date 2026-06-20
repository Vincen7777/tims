export function normalizeNpwp(npwp: string): string {
  // Remove all non-digit characters for comparison
  return npwp.replace(/\D/g, '');
}

export function formatNpwp(npwp: string): string {
  const digits = npwp.replace(/\D/g, '');
  if (digits.length < 15) return npwp;

  // Format: XX.XXX.XXX.X-XXX.XXX
  return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}.${digits.slice(8, 9)}-${digits.slice(9, 12)}.${digits.slice(12, 15)}`;
}

export function validateNoFaktur(noFaktur: string): boolean {
  // 17 digit angka
  return /^\d{17}$/.test(noFaktur.replace(/\D/g, ''));
}

export function validateNpwp(npwp: string): boolean {
  const digits = npwp.replace(/\D/g, '');
  // NPWP is 15 digits
  return digits.length >= 15;
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}
