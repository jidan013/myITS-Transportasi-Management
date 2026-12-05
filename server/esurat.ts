import fs from "node:fs/promises";
import path from "node:path";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { PDFFont, PDFPage } from "pdf-lib";

export interface ESuratData {
  nama: string;
  nrp: string;
  unitKerja: string;
  keperluan: string;
  kendaraan: string;
  nomorPolisi: string;
  tanggalPinjam: Date;
  tanggalKembali: Date;
  tanggalSurat: Date;
}

/* ---------- Ukuran & warna ---------- */
const W = 595.28; // A4
const H = 841.89;
const ML = 62;
const MR = W - 62;
const SIZE = 11;
const LINE = 15;

const LIGHT_BLUE = rgb(0.4, 0.69, 0.85);
const NAVY = rgb(0.16, 0.16, 0.45);
const BLACK = rgb(0, 0, 0);
const GRAY = rgb(0.35, 0.35, 0.35);

/* ---------- Helper teks ---------- */

// Font standar PDF hanya mendukung Latin-1: buang karakter lain agar tidak error
function clean(s: string): string {
  return s
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, "?")
    .trim();
}

function wrap(text: string, font: PDFFont, size: number, maxW: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of clean(text).split(/\s+/).filter(Boolean)) {
    const test = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(test, size) <= maxW) {
      line = test;
      continue;
    }
    if (line) lines.push(line);
    // kata sangat panjang: potong per karakter
    let chunk = "";
    for (const ch of word) {
      if (font.widthOfTextAtSize(chunk + ch, size) > maxW) {
        lines.push(chunk);
        chunk = ch;
      } else chunk += ch;
    }
    line = chunk;
  }
  if (line) lines.push(line);
  return lines.length ? lines : ["-"];
}

// Kecilkan ukuran huruf sampai teks muat dalam lebar maksimum
function fitSize(text: string, font: PDFFont, size: number, maxW: number): number {
  let s = size;
  while (s > 5 && font.widthOfTextAtSize(text, s) > maxW) s -= 0.25;
  return s;
}

const tgl = (d: Date, tz: string) =>
  d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: tz });

// Coba beberapa nama file (server Linux membedakan huruf besar/kecil)
async function loadLogo(): Promise<Buffer | null> {
  for (const name of ["logo-ITS.png", "logo-its.png"]) {
    try {
      return await fs.readFile(path.join(process.cwd(), "public", name));
    } catch {
      /* coba nama berikutnya */
    }
  }
  return null;
}

/* ---------- Generator ---------- */

export async function generateESurat(d: ESuratData): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle("Surat Peminjaman Kendaraan");
  pdf.setAuthor("Biro Manajemen Aset ITS");
  const page: PDFPage = pdf.addPage([W, H]);

  const regular = await pdf.embedFont(StandardFonts.TimesRoman);
  const bold = await pdf.embedFont(StandardFonts.TimesRomanBold);
  const italic = await pdf.embedFont(StandardFonts.TimesRomanItalic);

  const text = (t: string, x: number, y: number, size = SIZE, font = regular, color = BLACK) =>
    page.drawText(clean(t), { x, y, size, font, color });

  /* ================= KOP SURAT ================= */
  const LOGO = 84;
  const LOGO_TOP = H - 38;
  const logoBytes = await loadLogo();
  let textLeft = ML;
  if (logoBytes) {
    try {
      const img = await pdf.embedPng(logoBytes);
      // pertahankan rasio asli logo
      const scale = Math.min(LOGO / img.width, LOGO / img.height);
      const lw = img.width * scale;
      const lh = img.height * scale;
      page.drawImage(img, { x: ML, y: LOGO_TOP - lh - (LOGO - lh) / 2, width: lw, height: lh });
      textLeft = ML + LOGO + 6;
    } catch {
      /* file bukan PNG valid: lanjut tanpa logo */
    }
  }
  const areaW = MR - textLeft;
  const cx = textLeft + areaW / 2;

  const center = (t: string, y: number, size: number, font: PDFFont, color = BLACK) => {
    const s = fitSize(t, font, size, areaW);
    const w = font.widthOfTextAtSize(t, s);
    page.drawText(t, { x: cx - w / 2, y, size: s, font, color });
  };

  center("KEMENTERIAN PENDIDIKAN TINGGI, SAINS,", H - 52, 13, bold, LIGHT_BLUE);
  center("DAN TEKNOLOGI", H - 67, 13, bold, LIGHT_BLUE);
  center("INSTITUT TEKNOLOGI SEPULUH NOPEMBER", H - 84, 14.5, bold, NAVY);
  center("BIRO MANAJEMEN ASET", H - 99, 11.5, bold, NAVY);
  center("Gedung KPA, Lantai 2, Ruang Biro Manajemen Aset, Kampus ITS, Sukolilo, Surabaya 60111", H - 111, 8, regular);
  center("Telepon: 031 599425154  |  email: biro_mjmn_aset@its.ac.id", H - 121, 8, regular);

  const ruleY = H - 136;
  page.drawLine({ start: { x: ML, y: ruleY }, end: { x: MR, y: ruleY }, thickness: 2.2, color: LIGHT_BLUE });
  page.drawLine({ start: { x: ML, y: ruleY - 3.5 }, end: { x: MR, y: ruleY - 3.5 }, thickness: 0.7, color: NAVY });

  /* ================= NOMOR / LAMPIRAN / PERIHAL ================= */
  let y = ruleY - 30;
  const HEAD_COLON = ML + 58;
  const HEAD_VALUE = ML + 70;
  const headRow = (label: string, value: string, blank = false) => {
    text(label, ML, y);
    text(":", HEAD_COLON, y);
    if (blank) {
      // Nomor surat dikosongkan, diisi manual
      page.drawLine({
        start: { x: HEAD_VALUE, y: y - 2 },
        end: { x: HEAD_VALUE + 170, y: y - 2 },
        thickness: 0.6,
        color: BLACK,
      });
    } else {
      text(value, HEAD_VALUE, y);
    }
    y -= LINE;
  };
  headRow("Nomor", "", true);
  headRow("Lampiran", "-");
  headRow("Perihal", "Peminjaman Kendaraan Dinas");

  /* ================= KEPADA ================= */
  y -= 12;
  text("Kepada Yth.", ML, y);
  y -= LINE;
  text("Kepala Biro Manajemen Aset", ML, y, SIZE, bold);
  y -= LINE;
  text("Kampus ITS Sukolilo", ML, y);
  y -= LINE;
  text("Surabaya", ML, y);

  /* ================= ISI ================= */
  y -= 26;
  text("Dengan hormat,", ML, y);
  y -= LINE + 1;
  for (const l of wrap(
    "Sehubungan dengan kebutuhan kegiatan dinas di lingkungan Institut Teknologi Sepuluh Nopember (ITS), bersama ini kami mengajukan peminjaman kendaraan dinas dengan rincian sebagai berikut:",
    regular,
    SIZE,
    MR - ML,
  )) {
    text(l, ML, y);
    y -= LINE;
  }

  // Tabel rincian
  y -= 6;
  const LABEL_X = ML + 14;
  const COLON_X = ML + 118;
  const VALUE_X = ML + 130;
  const row = (label: string, value: string, boldValue = false) => {
    const font = boldValue ? bold : regular;
    const lines = wrap(value, font, SIZE, MR - VALUE_X);
    text(label, LABEL_X, y);
    text(":", COLON_X, y);
    for (const l of lines) {
      text(l, VALUE_X, y, SIZE, font);
      y -= LINE;
    }
  };
  row("Nama", d.nama, true);
  row("NIP / NRP", d.nrp);
  row("Unit Kerja", d.unitKerja);
  row("Kendaraan", d.kendaraan);
  row("Nomor Polisi", d.nomorPolisi);
  row("Tanggal Pinjam", tgl(d.tanggalPinjam, "UTC"));
  row("Tanggal Kembali", tgl(d.tanggalKembali, "UTC"));
  row("Keperluan", d.keperluan);

  y -= 10;
  for (const l of wrap(
    "Demikian surat ini kami sampaikan. Atas perhatian dan kerja sama Bapak/Ibu, kami mengucapkan terima kasih.",
    regular,
    SIZE,
    MR - ML,
  )) {
    text(l, ML, y);
    y -= LINE;
  }

  /* ================= TANDA TANGAN (PEMOHON, KANAN) ================= */
  y -= 16;
  const COL_W = 200;
  const colX = MR - COL_W;

  const centerIn = (t: string, yy: number, size: number, font: PDFFont) => {
    const c = clean(t);
    const s = fitSize(c, font, size, COL_W);
    const w = font.widthOfTextAtSize(c, s);
    page.drawText(c, { x: colX + (COL_W - w) / 2, y: yy, size: s, font });
  };

  centerIn(`Surabaya, ${tgl(d.tanggalSurat, "Asia/Jakarta")}`, y, SIZE, regular);
  y -= 16;
  centerIn("Pemohon,", y, SIZE, regular);

  // Ruang tanda tangan + garis
  const sigLineY = y - 72;
  page.drawLine({
    start: { x: colX + 10, y: sigLineY },
    end: { x: colX + COL_W - 10, y: sigLineY },
    thickness: 0.6,
    color: BLACK,
  });

  // Nama (membungkus jika panjang) lalu NIP/NRP
  let ny = sigLineY - 14;
  for (const l of wrap(d.nama, bold, SIZE, COL_W - 8)) {
    centerIn(l, ny, SIZE, bold);
    ny -= 13;
  }
  centerIn(`NIP/NRP. ${d.nrp}`, ny, 10, regular);

  /* ================= CATATAN ================= */
  const noteTop = 74;
  page.drawLine({ start: { x: ML, y: noteTop }, end: { x: MR, y: noteTop }, thickness: 0.5, color: GRAY });
  text("Catatan:", ML, noteTop - 11, 8, bold);
  text(
    "Dokumen ini dibuat otomatis oleh Sistem Peminjaman Kendaraan Dinas BMA ITS setelah pengajuan disetujui.",
    ML,
    noteTop - 22,
    7.5,
    italic,
    GRAY,
  );
  text(
    "Nomor surat diisi oleh pihak yang berwenang. Tanda tangan dibubuhkan oleh pemohon.",
    ML,
    noteTop - 32,
    7.5,
    italic,
    GRAY,
  );

  return pdf.save();
}