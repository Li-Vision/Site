import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";

export const metadata: Metadata = { title: "Recuperar senha" };

export default function Page() {
  // Suspense: o formulário lê ?next= da URL (useSearchParams).
  return (
    <Suspense>
      <AuthForm mode="forgot" />
    </Suspense>
  );
}
