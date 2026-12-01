import { AndroidIcon } from "@/components/AndroidIcon";

/** Botão de download do APK: cartão com o ícone do Android, no visual do site. */
export function ApkDownload({ href }: { href: string }) {
  return (
    <a
      href={href}
      download
      rel="noopener"
      className="group inline-flex items-center gap-4 rounded-2xl border border-line-cyan bg-surface px-6 py-4 shadow-lg shadow-primary/5 transition hover:-translate-y-0.5 hover:border-primary hover:bg-surface-alt hover:shadow-primary/15"
    >
      <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-bg-alt ring-1 ring-line transition group-hover:ring-[#3DDC84]/50">
        <AndroidIcon size={38} />
      </span>
      <span className="text-left">
        <span className="block text-xs font-medium uppercase tracking-wider text-muted">Baixar para</span>
        <span className="block text-xl font-bold leading-tight">Android</span>
        <span className="block text-xs text-subtle">Arquivo APK · instalação manual</span>
      </span>
      <svg
        width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
        className="ml-2 text-primary transition group-hover:translate-y-0.5"
      >
        <path d="M12 4v12m0 0-5-5m5 5 5-5M5 20h14" />
      </svg>
    </a>
  );
}
