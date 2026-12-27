import type { Metadata } from "next";
import { Anek_Latin } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const anek = Anek_Latin({ subsets: ["latin", "latin-ext"], variable: "--font-anek", axes: ["wdth"] });

export const metadata: Metadata = {
  title: "Purchase order review",
  description: "Check purchase orders against the approved quote before accepting them.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN" className={anek.variable}>
      <body>{children}</body>
    </html>
  );
}
