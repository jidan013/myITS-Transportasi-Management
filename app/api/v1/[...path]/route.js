import { HttpError, handle, parseId } from "@/server/http";
import {
  login,
  account,
  vehicles,
  sop,
  createBooking,
  readBookings,
  review,
  letter,
} from "@/server/handlers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const query = (r) => r.nextUrl.searchParams;

const routes = [
  // Auth
  ["POST", /^adminbma\/login$/, (r) => login(r)],
  ["GET", /^adminbma\/me$/, (r) => account(r, false)],
  ["DELETE", /^adminbma\/logout$/, (r) => account(r, true)],

  // Kendaraan
  ["GET POST", /^vehicles$/, (r) => vehicles(r)],
  ["GET PUT DELETE", /^vehicles\/(\d+)$/, (r, id) => vehicles(r, parseId(id))],

  // SOP
  ["GET POST", /^sop$/, (r) => sop(r)],
  ["GET", /^sop\/(\d+)\/download$/, (r, id) => sop(r, parseId(id), true)],
  ["POST DELETE", /^sop\/(\d+)$/, (r, id) => sop(r, parseId(id))],

  // Booking
  ["POST", /^booking$/, (r) => createBooking(r)],
  ["GET", /^booking$/, (r) => readBookings("index", null, query(r))],
  [
    "GET",
    /^booking\/(available-vehicles|pending|approved-list)$/,
    (r, kind) => readBookings(kind, null, query(r)),
  ],
  [
    "GET",
    /^booking\/(check|detail)\/(\d+)$/,
    (_r, kind, id) => readBookings(kind, parseId(id)),
  ],
  ["GET", /^booking\/schedule\/range$/, (r) => readBookings("range", null, query(r))],
  [
    "GET",
    /^booking\/schedule\/vehicle\/(\d+)$/,
    (_r, id) => readBookings("vehicle", parseId(id)),
  ],
  [
    "PATCH",
    /^booking\/(\d+)\/(approve|reject)$/,
    (r, id, action) => review(r, parseId(id), action === "approve"),
  ],
  [
    "GET",
    /^booking\/(\d+)\/download\/(\d+)$/,
    (_r, id, nrp) => letter(parseId(id), nrp),
  ],

  // Kalender
  ["GET", /^calendar$/, () => readBookings("calendar")],
];

// handle() sudah mengubah HttpError, ZodError, dan kode Prisma menjadi JSON
// { success: false, message }, jadi tidak perlu try/catch lagi di sini.
const dispatch = handle(async (req, ctx) => {
  const path = (await ctx.params).path.join("/");
  let matched = false;

  for (const [methods, pattern, handler] of routes) {
    const match = pattern.exec(path);
    if (!match) continue;
    matched = true;
    if (methods.split(" ").includes(req.method)) {
      return handler(req, ...match.slice(1));
    }
  }

  throw new HttpError(
    matched ? 405 : 404,
    matched ? "Metode tidak tersedia" : "Endpoint tidak ditemukan"
  );
});

export {
  dispatch as GET,
  dispatch as POST,
  dispatch as PUT,
  dispatch as PATCH,
  dispatch as DELETE,
};