export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { getStore } from "@/lib/data";
import { isDemo } from "@/lib/env";
import { BottomNav, SideNav } from "@/components/NavLinks";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getStore().currentUser();
  if (!user) redirect("/login");

  return (
    <div className="min-h-dvh md:flex">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-slate-200 bg-white p-4 md:flex md:sticky md:top-0 md:h-dvh">
        <div className="mb-6 flex items-center gap-2 px-2">
          <div className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 text-sm font-bold text-white">EW</div>
          <div>
            <div className="text-sm font-semibold leading-tight">Escala Web</div>
            <div className="text-xs text-slate-500">CRM de prospección</div>
          </div>
        </div>
        <SideNav />
        <div className="mt-auto rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
          <div className="font-medium text-slate-900">{user.name}</div>
          <div className="capitalize">{user.role}</div>
        </div>
      </aside>
      <div className="min-w-0 flex-1 pb-20 md:pb-0">
        {isDemo && (
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs text-amber-800">
            Modo demo: datos de ejemplo ficticios. Conecta Supabase y Google Places en las variables de entorno para usar datos reales.
          </div>
        )}
        <main className="mx-auto max-w-7xl p-4 md:p-6">{children}</main>
      </div>
      <BottomNav />
    </div>
  );
}
