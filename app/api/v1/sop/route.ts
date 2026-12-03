import { handle, HttpError, ok } from "@/server/http";
import { prisma } from "@/server/prisma";
import { requireAdmin } from "@/server/auth";
import { sopCreateSchema } from "@/server/validators";
import { assertBodySize, saveSopFile, serializeSop } from "@/server/sop";

export const runtime = "nodejs";

// GET /api/v1/sop (publik)
export const GET = handle(async () => {
  const docs = await prisma.sopDocument.findMany({ orderBy: { created_at: "desc" } });
  return ok(docs.map(serializeSop), { total: docs.length });
});

// POST /api/v1/sop (admin, multipart: name, description, status, file)
export const POST = handle(async (req) => {
  await requireAdmin(req);
  assertBodySize(req);
  const form = await req.formData();
  const meta = sopCreateSchema.parse({
    name: form.get("name") ?? undefined,
    description: form.get("description") ?? undefined,
    status: form.get("status") ?? undefined,
  });

  const file = form.get("file");
  if (!(file instanceof File)) {
    throw new HttpError(422, "Validasi gagal", { file: ["File wajib diunggah"] });
  }

  const saved = await saveSopFile(file);
  const doc = await prisma.sopDocument.create({
    data: { ...meta, description: meta.description ?? null, ...saved },
  });
  return ok(serializeSop(doc), { message: "Dokumen SOP berhasil diunggah" }, 201);
});
