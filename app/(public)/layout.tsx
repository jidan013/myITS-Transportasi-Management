import { SidebarLayouts } from "@/components/layouts/SidebarLayouts";
import type { Metadata } from "next";


export const metadata: Metadata = {
  title: "Landing - myITS Facility Transportasi ITS",
  description: "myITS Facility Transportasi ITS",
  icons: {
    icon: "/favicon.ico",
  },
};
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return <SidebarLayouts>{children}</SidebarLayouts>;
}