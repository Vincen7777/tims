"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getFakturList = getFakturList;
exports.getFakturDetail = getFakturDetail;
const prisma_1 = require("../lib/prisma");
async function getFakturList(query) {
    const page = query.page || 1;
    const limit = Math.min(query.limit || 25, 100);
    const skip = (page - 1) * limit;
    const where = {
        internal: { isDeleted: false },
    };
    if (query.search && query.search.length >= 3) {
        where.OR = [
            { noFaktur: { contains: query.search, mode: "insensitive" } },
            {
                internal: {
                    namaCustomer: { contains: query.search, mode: "insensitive" },
                },
            },
            { internal: { npwp: { contains: query.search, mode: "insensitive" } } },
        ];
    }
    if (query.dateFrom || query.dateTo) {
        where.createdAt = {};
        if (query.dateFrom) {
            where.createdAt.gte = new Date(query.dateFrom);
        }
        if (query.dateTo) {
            where.createdAt.lte = new Date(query.dateTo + "T23:59:59.999Z");
        }
    }
    if (query.rekonsiliasiStatus) {
        const statuses = query.rekonsiliasiStatus.split(",").map((s) => s.trim());
        where.statusRekonsiliasi = { in: statuses };
    }
    if (query.status) {
        where.internal = { ...where.internal, status: query.status };
    }
    const [data, total] = await Promise.all([
        prisma_1.prisma.rekonsiliasi.findMany({
            where,
            include: {
                internal: {
                    select: {
                        id: true,
                        tanggal: true,
                        noFaktur: true,
                        namaCustomer: true,
                        npwp: true,
                        dpp: true,
                        ppn: true,
                        dppPpn: true,
                        status: true,
                    },
                },
                coretax: {
                    select: {
                        id: true,
                        tanggal: true,
                        noFaktur: true,
                        subtotal: true,
                        ppn11: true,
                        totalDppPpn: true,
                    },
                },
            },
            skip,
            take: limit,
            orderBy: { createdAt: "desc" },
        }),
        prisma_1.prisma.rekonsiliasi.count({ where }),
    ]);
    return {
        data,
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
}
async function getFakturDetail(noFaktur) {
    return prisma_1.prisma.rekonsiliasi.findFirst({
        where: { noFaktur },
        include: {
            internal: true,
            coretax: true,
            timeline: { orderBy: { createdAt: "desc" } },
        },
    });
}
//# sourceMappingURL=fakturService.js.map