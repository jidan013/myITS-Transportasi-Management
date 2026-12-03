import { handle, HttpError, ok, parseId } from "@/server/http";
import { prisma } from "@/server/prisma";
import { requireAdmin } from "@/server/auth";
import { sopUpdateSchema } from "@/server/validators";
import { assertBodySize, removeSopFile, saveSopFile, serializeSop } from "@/server/sop";

export const runtime = "nodejs";
type Ctx = { params: Promise<{ id: string }> };

// POST /api/v1/sop/:id (admin) — update via POST karena multipart (sama seperti FE)
export const POST = handle(async (req, { params }: Ctx) => {
  await requireAdmin(req);
  assertBodySize(req);
  const id = parseId((await params).id);

  const existing = await prisma.sopDocument.findUnique({ where: { id } });
  if (!existing) throw new HttpError(404, "Dokumen tidak ditemukan");

  const form = await req.formData();
  const raw: Record<string, unknown> = {};
  for (const key of ["name", "description", "status"]) {
    const v = form.get(key);
    if (v !== null) raw[key] = v;
  }
  const meta = sopUpdateSchema.parse(raw);

  let fileData = {};
  const file = form.get("file");
  if (file instanceof File && file.size > 0) {
    fileData = await saveSopFile(file);
  }

  const doc = await prisma.sopDocument.update({ where: { id }, data: { ...meta, ...fileData } });
  if (Object.keys(fileData).length) await removeSopFile(existing.file_path);

  return ok(serializeSop(doc), { message: "Dokumen SOP berhasil diperbarui" });
});

// DELETE /api/v1/sop/:id (admin)
export const DELETE = handle(async (req, { params }: Ctx) => {
  await requireAdmin(req);
  const id = parseId((await params).id);

  const existing = await prisma.sopDocument.findUnique({ where: { id } });
  if (!existing) throw new HttpError(404, "Dokumen tidak ditemukan");

  await prisma.sopDocument.delete({ where: { id } });
  await removeSopFile(existing.file_path);
  return ok(null, { message: "Dokumen SOP berhasil dihapus" });
});
