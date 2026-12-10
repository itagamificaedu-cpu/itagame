"use client";

import { useState, useTransition } from "react";
import { enviarTurmaParaSalaAcao } from "@/app/actions/turmas";

export default function BotaoEnviarSala({ turmaId, ligada }: { turmaId: string; ligada: boolean }) {
  const [pendente, iniciar] = useTransition();
  const [aviso, setAviso] = useState("");

  return (
    <div className="mt-4">
      <button
        type="button"
        disabled={pendente}
        onClick={() =>
          iniciar(async () => {
            setAviso("");
            const r = await enviarTurmaParaSalaAcao(turmaId);
            if (!r.ligada) setAviso(r.erro ?? "Não foi possível enviar agora.");
            else setAviso(r.criados ? `${r.criados} aluno(s) novo(s) enviados para a Sala.` : "Tudo certo, a Sala já está igual.");
          })
        }
        className="rounded-lg bg-[#f5a623] px-4 py-2 text-sm font-bold text-white shadow-sm hover:brightness-105 disabled:opacity-60"
      >
        {pendente ? "Enviando..." : ligada ? "🔄 Atualizar na Sala" : "🚀 Enviar turma para a Sala"}
      </button>
      {aviso && <p className="mt-2 text-sm text-neutral-600">{aviso}</p>}
    </div>
  );
}
