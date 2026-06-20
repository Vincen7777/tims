import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";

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

export async function getFakturList(query: FakturQuery) {
  const page = query.page || 1;
  const limit = Math.min(query.limit || 25, 100);
  const skip = (page - 1) * limit;

  const where: Prisma.RekonsiliasiWhereInput = {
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
      (where.createdAt as Prisma.DateTimeFilter).gte = new Date(query.dateFrom);
    }
    if (query.dateTo) {
      (where.createdAt as Prisma.DateTimeFilter).lte = new Date(
        query.dateTo + "T23:59:59.999Z",
      );
    }
  }

  if (query.rekonsiliasiStatus) {
    const statuses = query.rekonsiliasiStatus.split(",").map((s) => s.trim());
    where.statusRekonsiliasi = { in: statuses as any };
  }

  if (query.status) {
    where.internal = { ...(where.internal as any), status: query.status };
  }

  const [data, total] = await Promise.all([
    prisma.rekonsiliasi.findMany({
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
    prisma.rekonsiliasi.count({ where }),
  ]);

  return {
    data,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function getFakturDetail(noFaktur: string) {
  return prisma.rekonsiliasi.findFirst({
    where: { noFaktur },
    include: {
      internal: true,
      coretax: true,
      timeline: { orderBy: { createdAt: "desc" } },
    },
  });
}
