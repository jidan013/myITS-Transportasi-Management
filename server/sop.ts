import { mkdir, writeFile, unlink } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import type { SopDocument } from "@prisma/client";
import { HttpError } from "./http";

/**
 * Penyimpanan lokal. Di Vercel/serverless filesystem read-only —
 * ganti dengan S3 / Vercel Blob / Cloudflare R2 untuk produksi.
 */
export const SOP_DIR = path.join(process.cwd(), "storage", "sop");

const MAX_SIZE = 10 * 1024 * 1024;

const formatBytes = (n: number) =>
  n < 1024 * 1024 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`;

export function assertBodySize(req: Request) {
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > MAX_SIZE + 100 * 1024) throw new HttpError(413, "Ukuran request terlalu besar");
}

const PDF_MAGIC = Buffer.from("%PDF-", "latin1");
const ZIP_MAGIC = Buffer.from([0x50, 0x4b, 0x03, 0x04]); // docx = zip

export async function saveSopFile(file: File) {
  const ext = file.name.split(".").pop()?.toLowerCase();
  if (ext !== "pdf" && ext !== "docx") {
    throw new HttpError(422, "Validasi gagal", { file: ["File harus berformat pdf atau docx"] });
  }
  if (file.size > MAX_SIZE) {
    throw new HttpError(422, "Validasi gagal", { file: ["Ukuran file maksimal 10 MB"] });
  }

  const buf = Buffer.from(await file.arrayBuffer());
  const magic = ext === "pdf" ? PDF_MAGIC : ZIP_MAGIC;
  if (!buf.subarray(0, magic.length).equals(magic)) {
    throw new HttpError(422, "Validasi gagal", { file: ["Isi file tidak sesuai ekstensi"] });
  }

  await mkdir(SOP_DIR, { recursive: true });
  const stored = `${randomUUID()}.${ext}`;
  await writeFile(path.join(SOP_DIR, stored), buf, { flag: "wx" });

  const safeName = path
    .basename(file.name)
    .replace(/[\u0000-\u001f\u007f"\\\/<>:*?|]/g, "_")
    .slice(0, 200);

  return {
    file_path: stored,
    file_name: safeName,
    file_size: formatBytes(file.size),
    file_type: ext,
  };
}

export const removeSopFile = (stored: string) =>
  unlink(path.join(SOP_DIR, path.basename(stored))).catch(() => {});

export const serializeSop = (doc: SopDocument) => ({
  ...doc,
  download_url: `/api/v1/sop/${doc.id}/download`,
});
