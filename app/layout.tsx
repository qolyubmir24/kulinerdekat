import type { Metadata } from "next";
import { Bricolage_Grotesque, DM_Sans } from "next/font/google";
import "./globals.css";
import { OfflineNotice } from "@/components/ui/OfflineNotice";

const display = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
});
const body = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "KulinerDekat — Temukan yang dekat, pahami yang ramai.",
    template: "%s · KulinerDekat",
  },
  description:
    "Peta tempat makan terdekat dan analisis hotspot kuliner di Yogyakarta.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${display.variable} ${body.variable}`}>
      <body className="font-sans antialiased">
        <OfflineNotice />
        {children}
      </body>
    </html>
  );
}
