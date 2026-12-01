import type { Metadata } from "next";
import { AdminNav, AdminNavCompact } from "./AdminNav";

export const metadata: Metadata = { title: { default: "Painel", template: "%s · Painel Li-Vision" } };

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="mx-auto flex max-w-[1600px] gap-6 px-4 py-6">
      <AdminNav />
      <div className="min-w-0 flex-1">
        <AdminNavCompact />
        {children}
      </div>
    </div>
  );
}
