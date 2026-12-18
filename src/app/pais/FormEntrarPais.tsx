"use client";

import { useActionState } from "react";
import { entrarPortal } from "@/app/actions/pais";

export default function FormEntrarPais() {
  const [estado, acao, pendente] = useActionState(entrarPortal, {});
  return (
    <form action={acao} className="mt-5 space-y-3">
      <input name="codigo" placeholder="Código (PAI-...)" autoCapitalize="characters" autoComplete="username" className="w-full rounded-xl border border-neutral-200 px-4 py-3 text-center font-mono text-lg uppercase text-neutral-900 placeholder:text-neutral-400" />
      <input name="senha" type="password" inputMode="numeric" maxLength={6} placeholder="Senha de 6 números" autoComplete="current-password" className="w-full rounded-xl border border-neutral-200 px-4 py-3 text-center font-mono text-lg tracking-widest text-neutral-900 placeholder:text-neutral-400" />
      {estado?.erro && <p className="text-center text-sm text-[#dc2626]">{estado.erro}</p>}
      <button disabled={pendente} className="w-full rounded-xl bg-[#f5a623] py-3 text-base font-extrabold text-white disabled:opacity-60">{pendente ? "Entrando…" : "Entrar"}</button>
    </form>
  );
}
