export interface ReconciliationSummary {
    total: number;
    match: number;
    selisihDpp: number;
    selisihPpn: number;
    selisihKeduanya: number;
    hanyaInternal: number;
    hanyaCoretax: number;
    totalSelisih: number;
    pendingResolve: number;
}
export declare function reconcileBatch(batchId: string): Promise<ReconciliationSummary>;
export interface RekapCustomer {
    namaCustomer: string;
    npwp: string;
    jumlahFaktur: number;
    totalDpp: number;
    totalPpn: number;
    totalDppPpn: number;
    fakturMatch: number;
    fakturBermasalah: number;
}
export declare function getRekapCustomer(dateFrom?: string, dateTo?: string): Promise<RekapCustomer[]>;
export declare function getRekapSupplier(dateFrom?: string, dateTo?: string): Promise<RekapCustomer[]>;
//# sourceMappingURL=reconciliationService.d.ts.map