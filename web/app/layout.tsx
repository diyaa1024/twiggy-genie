import type { Metadata } from "next";
import { Anek_Latin, Shrikhand } from "next/font/google";
import "./globals.css";

// Both are by Indian type designers. Shrikhand looks like hand-painted shop signs.
const shrikhand = Shrikhand({ subsets: ["latin"], weight: "400", variable: "--font-shrikhand" });
const anek = Anek_Latin({ subsets: ["latin"], axes: ["wdth"], variable: "--font-anek" });

export const metadata: Metadata = {
  title: "Twiggy Genie: wish for food",
  description: "Say what you feel like eating. Genie finds it, checks it against your food rules, and orders only when you say yes.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${shrikhand.variable} ${anek.variable}`}>
      <body>{children}</body>
    </html>
  );
}
