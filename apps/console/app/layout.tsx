import type { Metadata } from "next";
import "./globals.css";
import { NavBar } from "@/components/NavBar";

export const metadata: Metadata = {
  title: "Warrant",
  description: "Prove a decision followed a certified policy — without revealing the applicant's data.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen font-sans antialiased">
        <NavBar />
        {children}
      </body>
    </html>
  );
}
