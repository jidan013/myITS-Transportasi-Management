import { NextResponse } from "next/server";
import { handle, ok, readJson } from "@/server/http";
import { prisma } from "@/server/prisma";
import { requireAdmin } from "@/server/auth";
import { vehicleCreateSchema } from "@/server/validators";

// GET /api/v1/vehicles (publik)
export const GET = handle(async () => {
  const data = await prisma.vehicle.findMany({ orderBy: { id: "asc" } });
  return NextResponse.json({ success: true, data, total: data.length });
});

// POST /api/v1/vehicles (admin)
export const POST = handle(async (req) => {
  await requireAdmin(req);
  const body = vehicleCreateSchema.parse(await readJson(req));
  const data = await prisma.vehicle.create({ data: body });
  return ok(data, { message: "Kendaraan berhasil ditambahkan" }, 201);
});
