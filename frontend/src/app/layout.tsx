import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { Navbar } from "@/components/Navbar";
import { AppFooter } from "@/components/AppFooter";

export const metadata: Metadata = {
  title: "PATHFINDER — Discover Before You Decide",
  description:
    "Interactive CareerVerse workplace simulations, Career DNA interest visualization, Career Constellation network, Class 10 stream advisor, and verified Indian career pathways for Class 9–12 students.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-[100dvh] flex flex-col">
        <AuthProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <AppFooter />
        </AuthProvider>
      </body>
    </html>
  );
}
