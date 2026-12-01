import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { VLibrasWidget } from "@/components/VLibras";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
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
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-line py-8 text-sm text-subtle">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4">
            <p>© {new Date().getFullYear()} Li-Vision · Acessibilidade em Libras com visão computacional</p>
            <nav className="flex gap-4">
              <Link href="/traduzir" className="hover:text-fg">Traduzir</Link>
              <Link href="/aprender" className="hover:text-fg">Aprender</Link>
              <Link href="/#baixar" className="hover:text-fg">Baixar o app</Link>
            </nav>
          </div>
        </footer>
        <VLibrasWidget />
      </body>
    </html>
  );
}
