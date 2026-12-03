import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public errors?: Record<string, string[]>,
  ) {
    super(message);
  }
}

export const ok = <T>(
  data: T,
  extra: Record<string, unknown> = {},
  status = 200,
) => NextResponse.json({ success: true, data, ...extra }, { status });

export function parseId(value: string): number {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 2147483647) {
    throw new HttpError(404, "Data tidak ditemukan");
  }
  return n;
}

/** Bungkus handler: semua error dijadikan JSON { success:false, message } */
export function handle<C = unknown>(
  fn: (req: NextRequest, ctx: C) => Promise<Response>,
) {
  return async (req: NextRequest, ctx: C): Promise<Response> => {
    try {
      return await fn(req, ctx);
    } catch (e) {
      if (e instanceof HttpError) {
        return NextResponse.json(
          { success: false, message: e.message, errors: e.errors },
          { status: e.status },
        );
      }
      if (e instanceof ZodError) {
        return NextResponse.json(
          {
            success: false,
            message: "Validasi gagal",
            errors: e.flatten().fieldErrors,
          },
          { status: 422 },
        );
      }
      const code = (e as { code?: string } | null)?.code;
      if (code === "P2002") {
        return NextResponse.json(
          { success: false, message: "Data sudah ada (duplikat)" },
          { status: 422 },
        );
      }
      if (code === "P2025") {
        return NextResponse.json(
          { success: false, message: "Data tidak ditemukan" },
          { status: 404 },
        );
      }
      if (code === "P2003") {
        return NextResponse.json(
          { success: false, message: "Data terkait tidak valid" },
          { status: 422 },
        );
      }
      console.error(e);
      return NextResponse.json(
        { success: false, message: "Terjadi kesalahan pada server" },
        { status: 500 },
      );
    }
  };
}

/** Parse body JSON; body rusak -> 400 (bukan 500) */
export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new HttpError(400, "Body JSON tidak valid");
  }
}
