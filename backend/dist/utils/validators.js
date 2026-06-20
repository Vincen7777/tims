"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeNpwp = normalizeNpwp;
exports.formatNpwp = formatNpwp;
exports.validateNoFaktur = validateNoFaktur;
exports.validateNpwp = validateNpwp;
exports.formatCurrency = formatCurrency;
exports.formatDate = formatDate;
function normalizeNpwp(npwp) {
    // Remove all non-digit characters for comparison
    return npwp.replace(/\D/g, '');
}
function formatNpwp(npwp) {
    const digits = npwp.replace(/\D/g, '');
    if (digits.length < 15)
        return npwp;
    // Format: XX.XXX.XXX.X-XXX.XXX
    return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}.${digits.slice(8, 9)}-${digits.slice(9, 12)}.${digits.slice(12, 15)}`;
}
function validateNoFaktur(noFaktur) {
    // 17 digit angka
    return /^\d{17}$/.test(noFaktur.replace(/\D/g, ''));
}
function validateNpwp(npwp) {
    const digits = npwp.replace(/\D/g, '');
    // NPWP is 15 digits
    return digits.length >= 15;
}
function formatCurrency(value) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(value);
}
function formatDate(date) {
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}
//# sourceMappingURL=validators.js.map