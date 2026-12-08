# Li-Vision — site

Versão web do Li-Vision: divulgação do projeto, módulo de aprendizado, tradução
para Libras (VLibras) e o painel de administração pensado para tela grande.

Next.js 16 (App Router) + TypeScript + Tailwind CSS 4, hospedado na Vercel.
Os dados vêm da mesma API do app ([Li-Vision/API](https://github.com/Li-Vision/API)).

## Páginas

| Área | Rotas |
|---|---|
| Sem login (só estas três) | `/` (apresentação e download do APK), `/entrar`, `/recuperar-senha` |
| Com conta | `/traduzir`, `/aprender`, `/aprender/[id]`, `/perfil`, `/ranking` |
| Admin | `/admin` (visão geral), `/admin/quarentena`, `/admin/datasets`, `/admin/datasets/[id]`, `/admin/video`, `/admin/modelos`, `/admin/modelos/[nome]`, `/admin/treino`, `/admin/aprendizado`, `/admin/config` |

A quarentena recebe sozinha as capturas novas suspeitas. As amostras antigas
apontadas pela auditoria aparecem no topo da tela e só entram na fila de revisão
quando o admin pede (saem do treino até serem aprovadas).

Na quarentena: `↑`/`↓` navegam, `1`–`9` escolhem o sinal, `S` usa o sugerido,
`A` aprova e `D` `D` descarta.

## Importar vídeo

`/admin/video` detecta mãos, corpo e rosto **no navegador** (o vídeo não sai do
computador) e envia só os pontos para `POST /collect/video-frames` da API, que
aplica as regras de conversão e a mesma validação da coleta do app. Os arquivos
`.task` em `public/mediapipe/` são os mesmos do app.

## Como a autenticação funciona

O navegador **nunca fala direto com a API** (padrão *backend-for-frontend*):

- `/api/auth/*` chama `/auth/login`, `/auth/register`… da API e guarda o token
  e o refresh token do Supabase em **cookies `httpOnly`** — nenhum script da
  página consegue lê-los.
- `/api/backend/<rota>` repassa as chamadas das telas para a API anexando o
  token, e renova a sessão sozinho quando ela expira. Só passam as rotas da
  lista em `src/lib/backend.ts`.
- `src/proxy.ts` só redireciona quem não está logado (ou não é admin) — uma
  checagem otimista. **Quem autoriza de verdade é a API**, que valida token e
  papel em toda chamada: forjar o cookie `lv_user` só abre uma tela vazia.

Por isso a API não precisa de CORS para o site.

**Site fechado:** sem sessão, só a página inicial, `/entrar` e
`/recuperar-senha` abrem; o resto redireciona para `/entrar`. O visitante vê no
cabeçalho apenas o botão "Entrar". A regra do `proxy.ts` lista só o que é
público, então uma página nova já nasce protegida. Não há cadastro no site: as
contas são criadas pelo app. O site também pede aos buscadores para não indexar
(`robots: noindex`).

## Rodando localmente

```bash
npm install
cp .env.example .env.local   # ajuste se for usar outra API
npm run dev                  # http://localhost:3000
```

Antes de abrir PR: `npm run lint`, `npx tsc --noEmit` e `npm run build`.

## Variáveis de ambiente

| Variável | Uso |
|---|---|
| `LIVISION_API_URL` | URL da API (só no servidor). Padrão: `https://li-vision-api.onrender.com` |
| `NEXT_PUBLIC_APK_URL` | Link do APK mais recente (build `production-apk` do EAS), usado no botão "Baixar" |

## Deploy na Vercel

1. Importe o repositório `Li-Vision/Site` na Vercel (framework: Next.js, sem ajustes).
2. Em *Settings → Environment Variables*, defina as variáveis acima.
3. Cada push na `main` publica; cada PR ganha uma URL de pré-visualização.

A API está no plano gratuito do Render e dorme quando fica parada: a primeira
chamada pode levar ~50 s. As telas mostram um aviso quando isso acontece.
