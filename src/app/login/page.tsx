import { redirect } from "next/navigation";
import { isDemo } from "@/lib/env";
import LoginForm from "./LoginForm";

export default function LoginPage() {
  if (isDemo) redirect("/buscar");
  return (
    <div className="grid min-h-dvh place-items-center p-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-2">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-brand-600 text-sm font-bold text-white">EW</div>
          <div>
            <div className="font-semibold leading-tight">Escala Web</div>
            <div className="text-xs text-slate-500">CRM de prospección</div>
          </div>
        </div>
        <LoginForm />
      </div>
    </div>
  );
}
