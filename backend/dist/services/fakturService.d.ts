import { Prisma } from "@prisma/client";
export interface FakturQuery {
    page?: number;
    limit?: number;
    search?: string;
    dateFrom?: string;
    dateTo?: string;
    status?: string;
    rekonsiliasiStatus?: string;
    customerId?: string;
}
export declare function getFakturList(query: FakturQuery): Promise<{
    data: ({
        internal: {
            id: string;
            tanggal: Date;
            noFaktur: string;
            namaCustomer: string;
            npwp: string;
            dpp: Prisma.Decimal;
            ppn: Prisma.Decimal;
            dppPpn: Prisma.Decimal;
            status: import(".prisma/client").$Enums.FakturStatus;
        } | null;
        coretax: {
            id: string;
            tanggal: string | null;
            noFaktur: string;
            subtotal: Prisma.Decimal | null;
            ppn11: Prisma.Decimal | null;
            totalDppPpn: Prisma.Decimal | null;
        } | null;
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        noFaktur: string;
        internalId: string | null;
        coretaxId: string | null;
        statusRekonsiliasi: import(".prisma/client").$Enums.StatusRekonsiliasi;
        selisihDpp: Prisma.Decimal | null;
        selisihPpn: Prisma.Decimal | null;
        selisihTotal: Prisma.Decimal | null;
        catatan: string | null;
        flaggedBy: string | null;
        flaggedAt: Date | null;
        resolvedAt: Date | null;
    })[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}>;
export declare function getFakturDetail(noFaktur: string): Promise<({
    internal: {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        tanggal: Date;
        noFaktur: string;
        namaCustomer: string;
        npwp: string;
        barang: string | null;
        qty: Prisma.Decimal | null;
        hargaDpp: Prisma.Decimal | null;
        nominalDpp: Prisma.Decimal | null;
        dpp: Prisma.Decimal;
        ppn: Prisma.Decimal;
        dppPpn: Prisma.Decimal;
        notaJual: string | null;
        status: import(".prisma/client").$Enums.FakturStatus;
        isUangMuka: boolean;
        sisaUangMuka: Prisma.Decimal | null;
        notaUangMuka: string | null;
        dipotongDp: Prisma.Decimal | null;
        isRetur: boolean;
        notaAsal: string | null;
        isDeleted: boolean;
        uploadBatchId: string;
    } | null;
    coretax: {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        tanggal: string | null;
        noFaktur: string;
        qty: Prisma.Decimal | null;
        status: string | null;
        isDeleted: boolean;
        uploadBatchId: string;
        referensi: string | null;
        penjual: string | null;
        npwpPenjual: string | null;
        pembeli: string | null;
        npwpPembeli: string | null;
        namaBarang: string | null;
        hargaSatuan: Prisma.Decimal | null;
        potongan: Prisma.Decimal | null;
        subtotal: Prisma.Decimal | null;
        ppn11: Prisma.Decimal | null;
        totalDppPpn: Prisma.Decimal | null;
    } | null;
    timeline: {
        id: string;
        createdAt: Date;
        noFaktur: string;
        eventType: import(".prisma/client").$Enums.TimelineEventType;
        deskripsi: string | null;
        metadata: Prisma.JsonValue | null;
        rekonsiliasiId: string;
    }[];
} & {
    id: string;
    createdAt: Date;
    updatedAt: Date;
    noFaktur: string;
    internalId: string | null;
    coretaxId: string | null;
    statusRekonsiliasi: import(".prisma/client").$Enums.StatusRekonsiliasi;
    selisihDpp: Prisma.Decimal | null;
    selisihPpn: Prisma.Decimal | null;
    selisihTotal: Prisma.Decimal | null;
    catatan: string | null;
    flaggedBy: string | null;
    flaggedAt: Date | null;
    resolvedAt: Date | null;
}) | null>;
//# sourceMappingURL=fakturService.d.ts.map