import { readFile } from "fs/promises";
import path from "path";
import { handle, HttpError, parseId } from "@/server/http";
import { prisma } from "@/server/prisma";
import { SOP_DIR } from "@/server/sop";

export const runtime = "nodejs";

const MIME: Record<string, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

// GET /api/v1/sop/:id/download (publik — dipakai window.open di FE)
export const GET = handle(async (_req, { params }: { params: Promise<{ id: string }> }) => {
  const id = parseId((await params).id);
  const doc = await prisma.sopDocument.findUnique({ where: { id } });
  if (!doc) throw new HttpError(404, "Dokumen tidak ditemukan");

  let buf: Buffer;
  try {
    buf = await readFile(path.join(SOP_DIR, path.basename(doc.file_path)));
  } catch {
    throw new HttpError(404, "File tidak ditemukan di server");
  }

  const isPdf = doc.file_type === "pdf";
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": MIME[doc.file_type] ?? "application/octet-stream",
      // PDF boleh tampil di tab baru (disandbox); docx selalu diunduh
      "Content-Disposition": `${isPdf ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(doc.file_name)}`,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
});
