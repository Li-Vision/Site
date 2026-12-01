import { Spinner } from "@/components/ui";

/** Carregando, com o aviso de servidor acordando quando demora. */
export function Loading({ slow }: { slow?: boolean }) {
  return (
    <div className="space-y-2 py-8">
      <Spinner />
      {slow && (
        <p className="text-sm text-subtle">
          O servidor estava em repouso e está acordando — pode levar até um minuto na primeira vez.
        </p>
      )}
    </div>
  );
}
