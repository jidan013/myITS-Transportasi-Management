import { handle, HttpError, ok, parseId, readJson } from "@/server/http";
import { prisma } from "@/server/prisma";
import { requireAdmin } from "@/server/auth";
import { vehicleUpdateSchema } from "@/server/validators";

type Ctx = { params: Promise<{ id: string }> };

// GET /api/v1/vehicles/:id (publik)
export const GET = handle(async (_req, { params }: Ctx) => {
  const id = parseId((await params).id);
  const data = await prisma.vehicle.findUnique({ where: { id } });
  if (!data) throw new HttpError(404, "Kendaraan tidak ditemukan");
  return ok(data);
});

// PUT /api/v1/vehicles/:id (admin)
export const PUT = handle(async (req, { params }: Ctx) => {
  await requireAdmin(req);
  const id = parseId((await params).id);
  const body = vehicleUpdateSchema.parse(await readJson(req));
  const data = await prisma.vehicle.update({ where: { id }, data: body });
  return ok(data, { message: "Kendaraan berhasil diperbarui" });
});

// DELETE /api/v1/vehicles/:id (admin)
export const DELETE = handle(async (req, { params }: Ctx) => {
  await requireAdmin(req);
  const id = parseId((await params).id);
  await prisma.vehicle.delete({ where: { id } });
  return ok(null, { message: "Kendaraan berhasil dihapus" });
});
