"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, KanbanSquare, MessageSquareText, Search, Settings, Users } from "lucide-react";
import clsx from "clsx";

export const NAV = [
  { href: "/buscar", label: "Buscar", icon: Search },
  { href: "/pipeline", label: "Pipeline", icon: KanbanSquare },
  { href: "/leads", label: "Leads", icon: Users },
  { href: "/plantillas", label: "Mensajes", icon: MessageSquareText, soon: "Fase D" },
  { href: "/panel", label: "Panel", icon: BarChart3, soon: "Fase F" },
  { href: "/ajustes", label: "Ajustes", icon: Settings, soon: "Fase E" },
];

export function SideNav() {
  const path = usePathname();
  return (
    <nav className="flex flex-col gap-1">
      {NAV.map(({ href, label, icon: Icon, soon }) => {
        const active = path === href || path.startsWith(href + "/");
        return (
          <Link
            key={href}
            href={href}
            className={clsx(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition",
              active ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
            )}
          >
            <Icon className="h-4 w-4" />
            <span className="flex-1">{label}</span>
            {soon && <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">{soon}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

export function BottomNav() {
  const path = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-[1000] grid grid-cols-5 border-t border-slate-200 bg-white md:hidden">
      {NAV.slice(0, 5).map(({ href, label, icon: Icon }) => {
        const active = path === href || path.startsWith(href + "/");
        return (
          <Link
            key={href}
            href={href}
            className={clsx("flex flex-col items-center gap-0.5 py-2 text-[11px]", active ? "text-brand-600" : "text-slate-500")}
          >
            <Icon className="h-5 w-5" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
