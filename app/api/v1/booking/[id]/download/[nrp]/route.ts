import { handle, HttpError, parseId } from "@/server/http";
import { prisma } from "@/server/prisma";
import { generateBookingPdf } from "@/server/pdf";
import { nrpSchema } from "@/server/validators";
import { clientIp, rateLimit } from "@/server/rate-limit";

export const GET = handle(
  async (req, { params }: { params: Promise<{ id: string; nrp: string }> }) => {
    rateLimit(`download:${clientIp(req)}`, 20, 5 * 60 * 1000);
    const p = await params;
    if (!nrpSchema.safeParse(p.nrp).success) throw new HttpError(404, "Data booking tidak ditemukan");
    const id = parseId(p.id);

    const booking = await prisma.booking.findFirst({
      where: { id, nrp: p.nrp },
      include: { vehicle: true },
    });
    if (!booking) throw new HttpError(404, "Data booking tidak ditemukan");
    if (booking.status !== "disetujui") {
      throw new HttpError(403, "E-Surat hanya tersedia untuk booking yang sudah disetujui");
    }

    const pdf = await generateBookingPdf(booking);
    return new Response(Buffer.from(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="e-surat_${id}.pdf"`,
      },
    });
  },
);
