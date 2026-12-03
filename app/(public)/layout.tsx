import { SidebarLayouts } from "@/components/layouts/SidebarLayouts";
import type { Metadata } from "next";


export const metadata: Metadata = {
  title: "myITS Transportasi Management",
  description: "myITS Transportasi Management",
  icons: {
    icon: "/favicon.ico",
  },
};
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return <SidebarLayouts>{children}</SidebarLayouts>;
}