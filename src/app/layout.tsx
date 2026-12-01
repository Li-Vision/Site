import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Shell } from "@/components/Shell";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  // Site fechado (só com login): não faz sentido aparecer em buscadores.
  robots: { index: false, follow: false },
  title: { default: "Li-Vision — Libras com visão computacional", template: "%s · Li-Vision" },
  description:
    "Li-Vision reconhece sinais de Libras pela câmera do celular e transforma em texto e voz. Aprenda Libras, traduza textos e ajude a treinar o modelo.",
  openGraph: {
    title: "Li-Vision",
    description: "Reconhecimento de Libras pela câmera, aprendizado e tradução.",
    locale: "pt_BR",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${inter.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
