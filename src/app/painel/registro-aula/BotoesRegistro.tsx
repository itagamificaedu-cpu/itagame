"use client";

import { useState, useTransition } from "react";
import { desfazerRegistroAula } from "@/app/actions/registroAula";

export function BotaoCopiar({ texto, rotulo = "Copiar" }: { texto: string; rotulo?: string }) {
  const [copiado, setCopiado] = useState(false);
  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
    } catch {
      const area = document.createElement("textarea");
      area.value = texto;
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    setCopiado(true);
    setTimeout(() => setCopiado(false), 1800);
  }
  return (
    <button
      type="button"
      onClick={copiar}
      disabled={!texto}
      className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold text-white shadow-sm transition disabled:opacity-40 ${
        copiado ? "bg-[#27ae60]" : "bg-[#1e3a5f] hover:bg-[#162d4a]"
      }`}
    >
      {copiado ? "✓ Copiado" : `📋 ${rotulo}`}
    </button>
  );
}

export function BotaoDesfazerRegistro({ id }: { id: string }) {
  const [pendente, iniciar] = useTransition();
  return (
    <button
      type="button"
      disabled={pendente}
      onClick={() => {
        if (confirm("Desmarcar esta aula? No Diário Online nada muda.")) iniciar(() => desfazerRegistroAula(id));
      }}
      className="text-xs font-semibold text-neutral-400 hover:text-red-600"
    >
      {pendente ? "..." : "Desmarcar"}
    </button>
  );
}
