import type { Metadata } from "next";
import type { ReactNode } from "react";
import SiteFooter from "@/components/site-footer";
import SiteHeader from "@/components/site-header";
import ToastProvider from "@/components/toast-provider";
import { UI_ASSETS } from "@/lib/ui-assets";
import "./globals.css";

export const metadata: Metadata = {
  title: "TigerOrgs",
  description: "Discover and connect with NCF student organizations.",
  icons: { icon: `/assets/${UI_ASSETS.favicon}` },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col antialiased">
        <ToastProvider>
          <SiteHeader />
          <div className="flex-1">{children}</div>
          <SiteFooter />
        </ToastProvider>
      </body>
    </html>
  );
}
