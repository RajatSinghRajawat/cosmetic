import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Shopter ERP - Cosmetic Wholesale & Retail Accounting",
  description:
    "Complete GST Billing, Inventory, Batch/Expiry, Udhaar, Supplier Ledger, Schemes, Barcode & Accounting ERP for Cosmetic Shops",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
