/*
 * Copia o WASM do MediaPipe para /public, para a tela de importar vídeo
 * carregá-lo do próprio site (nada de script de CDN numa sessão de admin).
 * Roda antes do `dev` e do `build`; a pasta de destino fica fora do git.
 */
import { cpSync } from "node:fs";
import { fileURLToPath } from "node:url";

const from = new URL("../node_modules/@mediapipe/tasks-vision/wasm/", import.meta.url);
const to = new URL("../public/mediapipe/wasm/", import.meta.url);
cpSync(fileURLToPath(from), fileURLToPath(to), { recursive: true });
