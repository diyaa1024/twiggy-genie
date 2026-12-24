import type { Metadata } from "next";
import { Anek_Latin } from "next/font/google";
import "./globals.css";

// One family from an Indian type studio. Its width can change too: headings and the logo use it wide.
const anek = Anek_Latin({ subsets: ["latin"], axes: ["wdth"], variable: "--font-anek" });

export const metadata: Metadata = {
  title: "Twiggy Genie: wish for food",
  description: "Say what you feel like eating. Genie finds it, checks it against your food rules, and orders only when you say yes.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={anek.variable}>
      <body>{children}</body>
    </html>
  );
}
