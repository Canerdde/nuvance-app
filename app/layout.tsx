import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ContextEngineProvider } from "@/core/context/ContextEngine";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Nuvance",
  description: "Hayatınıza göre şekillenen modern finans uygulaması.",
  manifest: "/manifest.json",
};

import { AuthProvider } from "@/core/context/AuthProvider";
import { ServiceProvider } from "@/core/context/ServiceProvider";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr">
      <body className={inter.className}>
        <AuthProvider>
          <ServiceProvider>
            <ContextEngineProvider>
              {children}
            </ContextEngineProvider>
          </ServiceProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
