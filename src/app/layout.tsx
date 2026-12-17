import type { Metadata } from "next";
import "./globals.css";
import { MediBridgeProvider } from "@/lib/store";

export const metadata: Metadata = {
  title: "Medi-Bridge — Smart Clinic Token Booking & Live Queue",
  description:
    "Swiggy-simple clinic token booking, real-time wait predictions, priority re-entry queues, and digital visit receipts.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F4F6F4] font-sans text-[#1A1F1C]">
        <MediBridgeProvider>{children}</MediBridgeProvider>
      </body>
    </html>
  );
}
