"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reconcileBatch = reconcileBatch;
exports.getRekapCustomer = getRekapCustomer;
exports.getRekapSupplier = getRekapSupplier;
const prisma_1 = require("../lib/prisma");
async function reconcileBatch(batchId) {
    const internalInvoices = await prisma_1.prisma.fakturInternal.findMany({
        where: { uploadBatchId: batchId, isDeleted: false },
    });
    const coretaxInvoices = await prisma_1.prisma.fakturCoretax.findMany({
        where: { uploadBatchId: batchId, isDeleted: false },
    });
    const coretaxMap = new Map(coretaxInvoices.map((c) => [c.noFaktur, c]));
    const internalMap = new Map(internalInvoices.map((i) => [i.noFaktur, i]));
    const summary = {
        total: 0,
        match: 0,
        selisihDpp: 0,
        selisihPpn: 0,
        selisihKeduanya: 0,
        hanyaInternal: 0,
        hanyaCoretax: 0,
        totalSelisih: 0,
        pendingResolve: 0,
    };
    const tolerance = 0; // Selisih 0 = MATCH, selisih > 0 = SELISIH
    for (const internal of internalInvoices) {
        const coretax = coretaxMap.get(internal.noFaktur);
        if (coretax) {
            const selisihDpp = Number(internal.dpp) - Number(coretax.subtotal || 0);
            const selisihPpn = Number(internal.ppn) - Number(coretax.ppn11 || 0);
            let status;
            if (Math.abs(selisihDpp) <= tolerance &&
                Math.abs(selisihPpn) <= tolerance) {
                status = "MATCH";
                summary.match++;
            }
            else if (Math.abs(selisihDpp) > tolerance &&
                Math.abs(selisihPpn) > tolerance) {
                status = "SELISIH_KEDUANYA";
                summary.selisihKeduanya++;
            }
            else if (Math.abs(selisihDpp) > tolerance) {
                status = "SELISIH_DPP";
                summary.selisihDpp++;
            }
            else {
                status = "SELISIH_PPN";
                summary.selisihPpn++;
            }
            const selisihTotal = selisihDpp + selisihPpn;
            await prisma_1.prisma.rekonsiliasi.upsert({
                where: { noFaktur: internal.noFaktur },
                create: {
                    noFaktur: internal.noFaktur,
                    internalId: internal.id,
                    coretaxId: coretax.id,
                    statusRekonsiliasi: status,
                    selisihDpp: Math.round(selisihDpp * 100) / 100,
                    selisihPpn: Math.round(selisihPpn * 100) / 100,
                    selisihTotal: Math.round(selisihTotal * 100) / 100,
                },
                update: {
                    internalId: internal.id,
                    coretaxId: coretax.id,
                    statusRekonsiliasi: status,
                    selisihDpp: Math.round(selisihDpp * 100) / 100,
                    selisihPpn: Math.round(selisihPpn * 100) / 100,
                    selisihTotal: Math.round(selisihTotal * 100) / 100,
                },
            });
            if (status !== "MATCH") {
                summary.totalSelisih += Math.abs(selisihTotal);
                summary.pendingResolve++;
            }
        }
        else {
            await prisma_1.prisma.rekonsiliasi.upsert({
                where: { noFaktur: internal.noFaktur },
                create: {
                    noFaktur: internal.noFaktur,
                    internalId: internal.id,
                    statusRekonsiliasi: "HANYA_INTERNAL",
                    selisihDpp: 0,
                    selisihPpn: 0,
                    selisihTotal: 0,
                },
                update: {
                    internalId: internal.id,
                    statusRekonsiliasi: "HANYA_INTERNAL",
                },
            });
            summary.hanyaInternal++;
            summary.pendingResolve++;
        }
    }
    for (const coretax of coretaxInvoices) {
        if (!internalMap.has(coretax.noFaktur)) {
            await prisma_1.prisma.rekonsiliasi.upsert({
                where: { noFaktur: coretax.noFaktur },
                create: {
                    noFaktur: coretax.noFaktur,
                    coretaxId: coretax.id,
                    statusRekonsiliasi: "HANYA_CORETAX",
                    selisihDpp: 0,
                    selisihPpn: 0,
                    selisihTotal: 0,
                },
                update: {
                    coretaxId: coretax.id,
                    statusRekonsiliasi: "HANYA_CORETAX",
                },
            });
            summary.hanyaCoretax++;
            summary.pendingResolve++;
        }
    }
    summary.total =
        summary.match +
            summary.selisihDpp +
            summary.selisihPpn +
            summary.selisihKeduanya +
            summary.hanyaInternal +
            summary.hanyaCoretax;
    return summary;
}
async function getRekapCustomer(dateFrom, dateTo) {
    const where = {
        internal: { status: "KELUARAN", isDeleted: false },
    };
    if (dateFrom || dateTo) {
        where.internal.tanggal = {};
        if (dateFrom)
            where.internal.tanggal.gte = new Date(dateFrom);
        if (dateTo)
            where.internal.tanggal.lte = new Date(dateTo + "T23:59:59.999Z");
    }
    const rekonsiliasi = await prisma_1.prisma.rekonsiliasi.findMany({
        where,
        include: {
            internal: {
                select: {
                    namaCustomer: true,
                    npwp: true,
                    dpp: true,
                    ppn: true,
                    dppPpn: true,
                    isRetur: true,
                },
            },
        },
    });
    const customerMap = new Map();
    for (const rek of rekonsiliasi) {
        if (!rek.internal)
            continue;
        const key = rek.internal.npwp;
        const multiplier = rek.internal.isRetur ? -1 : 1;
        if (!customerMap.has(key)) {
            customerMap.set(key, {
                namaCustomer: rek.internal.namaCustomer,
                npwp: rek.internal.npwp,
                jumlahFaktur: 0,
                totalDpp: 0,
                totalPpn: 0,
                totalDppPpn: 0,
                fakturMatch: 0,
                fakturBermasalah: 0,
            });
        }
        const entry = customerMap.get(key);
        entry.jumlahFaktur++;
        entry.totalDpp += Number(rek.internal.dpp) * multiplier;
        entry.totalPpn += Number(rek.internal.ppn) * multiplier;
        entry.totalDppPpn += Number(rek.internal.dppPpn) * multiplier;
        if (rek.statusRekonsiliasi === "MATCH")
            entry.fakturMatch++;
        else
            entry.fakturBermasalah++;
    }
    return Array.from(customerMap.values()).sort((a, b) => b.totalDppPpn - a.totalDppPpn);
}
async function getRekapSupplier(dateFrom, dateTo) {
    const where = {
        internal: { status: "MASUKAN", isDeleted: false },
    };
    if (dateFrom || dateTo) {
        where.internal.tanggal = {};
        if (dateFrom)
            where.internal.tanggal.gte = new Date(dateFrom);
        if (dateTo)
            where.internal.tanggal.lte = new Date(dateTo + "T23:59:59.999Z");
    }
    const rekonsiliasi = await prisma_1.prisma.rekonsiliasi.findMany({
        where,
        include: {
            internal: {
                select: {
                    namaCustomer: true,
                    npwp: true,
                    dpp: true,
                    ppn: true,
                    dppPpn: true,
                    isRetur: true,
                },
            },
        },
    });
    const supplierMap = new Map();
    for (const rek of rekonsiliasi) {
        if (!rek.internal)
            continue;
        const key = rek.internal.npwp;
        const multiplier = rek.internal.isRetur ? -1 : 1;
        if (!supplierMap.has(key)) {
            supplierMap.set(key, {
                namaCustomer: rek.internal.namaCustomer,
                npwp: rek.internal.npwp,
                jumlahFaktur: 0,
                totalDpp: 0,
                totalPpn: 0,
                totalDppPpn: 0,
                fakturMatch: 0,
                fakturBermasalah: 0,
            });
        }
        const entry = supplierMap.get(key);
        entry.jumlahFaktur++;
        entry.totalDpp += Number(rek.internal.dpp) * multiplier;
        entry.totalPpn += Number(rek.internal.ppn) * multiplier;
        entry.totalDppPpn += Number(rek.internal.dppPpn) * multiplier;
        if (rek.statusRekonsiliasi === "MATCH")
            entry.fakturMatch++;
        else
            entry.fakturBermasalah++;
    }
    return Array.from(supplierMap.values()).sort((a, b) => b.totalDppPpn - a.totalDppPpn);
}
//# sourceMappingURL=reconciliationService.js.map