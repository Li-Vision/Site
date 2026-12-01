import type { NextConfig } from "next";

/*
 * Cache Components fica DESLIGADO de propósito: quase todo o site depende da
 * sessão do usuário (cookie) e de dados de admin que precisam estar sempre
 * atualizados. No modelo anterior, que o Next 16 continua suportando, páginas
 * que leem cookies são dinâmicas sozinhas e o resto (a página inicial) segue
 * estático — sem precisar envolver cada leitura de sessão num <Suspense>.
 */
const nextConfig: NextConfig = {
  turbopack: {
    // Raiz explícita: há um package-lock.json solto acima desta pasta na
    // máquina de desenvolvimento, e sem isto o Turbopack o toma como raiz.
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    // Imagens do aprendizado e avatares vêm do Storage do Supabase.
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co" }],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
};

export default nextConfig;
