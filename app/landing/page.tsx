import type { Metadata } from "next";
import { LandingView } from "./landing-view";

export const metadata: Metadata = {
  title: "Landing - myITS Transportasi Management",
  description:
    "Sistem informasi pengelolaan transportasi ITS: peminjaman kendaraan, jadwal reservasi, dan status peminjaman.",
};

export default function LandingPage() {
  return <LandingView />;
}