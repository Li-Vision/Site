import Image from "next/image";
import Link from "next/link";
import { AndroidIcon } from "@/components/AndroidIcon";
import { ApkDownload } from "@/components/ApkDownload";
import { MembersOnly } from "@/components/MembersOnly";
import { ButtonLink, Card } from "@/components/ui";

const APK_URL = process.env.NEXT_PUBLIC_APK_URL;

const steps = [
  {
    n: "1",
    title: "A câmera vê a mão",
    text: "O próprio celular encontra os 21 pontos de cada mão (e, no modo holístico, corpo e rosto). A imagem não sai do aparelho.",
  },
  {
    n: "2",
    title: "Só os pontos viajam",
    text: "Cerca de 1 KB por quadro vai para o servidor — centenas de vezes menos que enviar vídeo, e funciona no 4G.",
  },
  {
    n: "3",
    title: "O modelo reconhece o sinal",
    text: "Redes neurais treinadas com gravações da comunidade identificam letras e gestos e devolvem texto e voz.",
  },
];

const features = [
  { title: "Reconhecimento pela câmera", text: "Faça o sinal em frente ao celular e veja o texto na hora, com leitura em voz alta.", tone: "text-primary" },
  { title: "Aprender Libras", text: "Módulos do alfabeto a expressões do dia a dia, com imagens de cada etapa do gesto.", tone: "text-purple" },
  { title: "Traduzir para Libras", text: "Escreva um texto e o avatar do VLibras sinaliza para você.", tone: "text-success" },
  { title: "Treine o modelo", text: "Grave sinais pelo app e ajude o Li-Vision a reconhecer mais pessoas e mais gestos.", tone: "text-gold" },
];

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-line">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{ background: "radial-gradient(60% 60% at 70% 30%, rgba(0,229,255,0.18), transparent 70%)" }}
        />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 md:grid-cols-2 md:py-28">
          <div>
            <p className="mb-4 inline-block rounded-full border border-line-cyan px-3 py-1 text-xs font-semibold text-primary">
              Acessibilidade em Libras · visão computacional
            </p>
            <h1 className="text-4xl font-extrabold leading-tight md:text-5xl">
              Sinais de Libras viram <span className="text-primary">texto e voz</span> pela câmera do celular.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-muted">
              O Li-Vision reconhece o alfabeto e gestos de Libras em tempo real, ensina quem está começando e traduz
              textos para Libras — tudo construído com a ajuda da comunidade.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="#baixar" className="gap-2.5 px-6 py-3 text-base"><AndroidIcon size={24} color="#06222a" eyes="#00e5ff" />Baixar o app</ButtonLink>
              <MembersOnly>
                <ButtonLink href="/traduzir" variant="outline" className="px-6 py-3 text-base">Traduzir um texto</ButtonLink>
              </MembersOnly>
            </div>
          </div>
          <div className="flex justify-center">
            <Image src="/logo.png" alt="Logo do Li-Vision" width={788} height={475} priority sizes="(min-width: 768px) 480px, 90vw" className="h-auto w-full max-w-[480px] drop-shadow-[0_0_40px_rgba(0,229,255,0.25)]" />
          </div>
        </div>
      </section>

      {/* Como funciona */}
      <section className="mx-auto max-w-7xl px-4 py-20">
        <h2 className="text-3xl font-bold">Como funciona</h2>
        <p className="mt-2 max-w-2xl text-muted">
          O trabalho pesado de visão acontece no próprio aparelho. O servidor recebe só coordenadas.
        </p>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {steps.map((s) => (
            <Card key={s.n} className="relative">
              <span className="absolute -top-4 left-5 flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-bold text-black">
                {s.n}
              </span>
              <h3 className="mt-3 text-lg font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm text-muted">{s.text}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Recursos */}
      <section className="border-y border-line bg-bg-alt">
        <div className="mx-auto max-w-7xl px-4 py-20">
          <h2 className="text-3xl font-bold">O que dá para fazer</h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f) => (
              <Card key={f.title}>
                <h3 className={`font-semibold ${f.tone}`}>{f.title}</h3>
                <p className="mt-2 text-sm text-muted">{f.text}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Privacidade */}
      <section className="mx-auto max-w-7xl px-4 py-20">
        <div className="grid gap-8 md:grid-cols-2">
          <div>
            <h2 className="text-3xl font-bold">Sua imagem fica com você</h2>
            <p className="mt-4 text-muted">
              O reconhecimento usa o MediaPipe rodando no próprio celular. Para o servidor vão apenas os pontos das
              mãos — nenhuma foto ou vídeo é enviado ou guardado.
            </p>
          </div>
          <div>
            <h2 className="text-3xl font-bold">Feito com a comunidade</h2>
            <p className="mt-4 text-muted">
              Cada sinal gravado pelo app passa por uma checagem automática de qualidade antes de entrar no
              treino. Quem mais contribui aparece no ranking.
            </p>
          </div>
        </div>
      </section>

      {/* Download */}
      <section id="baixar" className="border-t border-line bg-bg-alt">
        <div className="mx-auto flex max-w-7xl flex-col items-center px-4 py-20 text-center">
          <h2 className="text-3xl font-bold">Baixe o Li-Vision</h2>
          <p className="mt-3 max-w-xl text-muted">
            Disponível para Android. Baixe o APK e permita a instalação de apps de fontes externas quando o celular
            pedir.
          </p>
          {APK_URL ? (
            <div className="mt-8"><ApkDownload href={APK_URL} /></div>
          ) : (
            <p className="mt-8 rounded-lg border border-line px-4 py-3 text-sm text-subtle">
              O link de download será publicado em breve.
            </p>
          )}
          <MembersOnly>
            <p className="mt-6 text-sm text-subtle">
              Sem Android? Aqui no site você pode <Link href="/traduzir" className="text-primary hover:underline">traduzir textos</Link> e{" "}
              <Link href="/aprender" className="text-primary hover:underline">aprender Libras</Link>.
            </p>
          </MembersOnly>
        </div>
      </section>
    </>
  );
}
