"use client";

import { useTransition } from "react";
import { apagarInscricaoAulaAberta, marcarContatadoAulaAberta } from "@/app/actions/aulaAberta";

export function BotoesInscritoAulaAberta({ id, contatado, nome }: { id: string; contatado: boolean; nome: string }) {
  const [pendente, iniciar] = useTransition();
  return (
    <div className="flex items-center justify-end gap-2 whitespace-nowrap">
      <button
        type="button"
        disabled={pendente}
        onClick={() => iniciar(() => marcarContatadoAulaAberta(id, !contatado))}
        className={`rounded-lg px-3 py-1.5 text-xs font-bold ${contatado ? "bg-green-600 text-white" : "bg-neutral-100 text-neutral-700"}`}
      >
        {contatado ? "✓ Chamado" : "Marcar chamado"}
      </button>
      <button
        type="button"
        disabled={pendente}
        onClick={() => {
          if (confirm(`Apagar a inscrição de ${nome}?`)) iniciar(() => apagarInscricaoAulaAberta(id));
        }}
        className="rounded-lg px-2 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50"
        aria-label={`Apagar a inscrição de ${nome}`}
      >
        Apagar
      </button>
    </div>
  );
}
