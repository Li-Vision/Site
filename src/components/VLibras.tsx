"use client";

import Script from "next/script";

/*
 * Widget oficial do VLibras (governo federal): botão de acessibilidade que
 * traduz para Libras qualquer texto do site. Em sites ele funciona sem os
 * ajustes que o WebView do app precisa.
 *
 * Mesma versão fixada no app (App/constants/vlibras.ts): o governo muda o
 * comportamento do widget entre versões. O caminho do player tem que ser o
 * vlibras.gov.br — o jsDelivr serve o HTML do Unity como text/plain.
 */
const VLIBRAS_VERSION = "7.12.2";
const PLUGIN = `https://cdn.jsdelivr.net/gh/spbgovbr-vlibras/vlibras-portal@v${VLIBRAS_VERSION}/app/vlibras-plugin.js`;
const WIDGET_PATH = "https://vlibras.gov.br/app";

declare global {
  interface Window {
    VLibras?: { Widget: new (path: string) => unknown };
    plugin?: { translate?: (text: string) => void };
    __lvVLibras?: boolean;
  }
}

export function VLibrasWidget() {
  return (
    <>
      {/* Marcação exigida pelo plugin (atributos vw-*). */}
      <div {...{ vw: "" }} className="enabled">
        <div {...{ "vw-access-button": "" }} className="active" />
        <div {...{ "vw-plugin-wrapper": "" }}>
          <div className="vw-plugin-top-wrapper" />
        </div>
      </div>
      <Script
        src={PLUGIN}
        strategy="afterInteractive"
        onLoad={() => {
          if (window.VLibras && !window.__lvVLibras) {
            window.__lvVLibras = true;
            new window.VLibras.Widget(WIDGET_PATH);
          }
        }}
      />
    </>
  );
}

/**
 * Traduz um texto com o avatar. Abre o widget se ainda não estiver aberto e
 * espera o player carregar (o VLibras 7.12 só cria `window.plugin` depois).
 */
export async function translateWithVLibras(text: string, timeoutMs = 45000): Promise<void> {
  if (!window.plugin?.translate) {
    const button = document.querySelector<HTMLElement>("[vw-access-button]");
    button?.click();
  }
  const started = Date.now();
  while (!window.plugin?.translate) {
    if (Date.now() - started > timeoutMs) {
      throw new Error("O avatar do VLibras não carregou. Verifique a conexão e tente de novo.");
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  window.plugin.translate(text);
}
