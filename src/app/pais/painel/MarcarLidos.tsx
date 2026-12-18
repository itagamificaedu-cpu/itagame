"use client";

import { useTransition } from "react";
import { marcarAvisosLidos } from "@/app/actions/pais";

export function MarcarLidos() {
  const [pendente, iniciar] = useTransition();
  return (
    <button disabled={pendente} onClick={() => iniciar(async () => { await marcarAvisosLidos(); })} className="mt-3 w-full rounded-lg bg-[#1e3a5f] py-2 text-sm font-bold text-white disabled:opacity-60">
      {pendente ? "…" : "✔️ Li os avisos"}
    </button>
  );
}
