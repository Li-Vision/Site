import type { Metadata } from "next";
import { TranslateForm } from "./TranslateForm";

export const metadata: Metadata = {
  title: "Traduzir para Libras",
  description: "Escreva um texto e o avatar do VLibras sinaliza em Libras.",
};

export default function TraduzirPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold">Traduzir para Libras</h1>
      <p className="mt-2 text-muted">
        Escreva em português e o avatar do VLibras, do governo federal, sinaliza o texto. Na primeira vez o avatar
        leva alguns segundos para carregar.
      </p>
      <TranslateForm />
      <p className="mt-8 text-sm text-subtle">
        Dica: o botão azul no canto da tela também traduz qualquer texto do site — ative e clique no trecho.
      </p>
    </div>
  );
}
