"use client";

import { useState, useTransition } from "react";
import { editarTurma, excluirTurma } from "@/app/actions/turmas";

// Botões Editar e Excluir do cartão da turma.
export default function AcoesTurmaCliente({
  turmaId,
  nome,
  serie,
  totalAlunos,
  podeExcluir,
}: {
  turmaId: string;
  nome: string;
  serie: string;
  totalAlunos: number;
  podeExcluir: boolean;
}) {
  const [editando, setEditando] = useState(false);
  const [novoNome, setNovoNome] = useState(nome);
  const [novaSerie, setNovaSerie] = useState(serie);
  const [erro, setErro] = useState("");
  const [pendente, iniciar] = useTransition();

  if (editando) {
    return (
      <div className="space-y-2">
        <input value={novoNome} onChange={(e) => setNovoNome(e.target.value)} placeholder="Nome da turma"
          className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm" />
        <input value={novaSerie} onChange={(e) => setNovaSerie(e.target.value)} placeholder="Série/ano"
          className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm" />
        {erro && <p className="text-xs text-red-600">{erro}</p>}
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setEditando(false)}
            className="rounded-lg border border-neutral-300 py-2 text-sm font-semibold text-neutral-600">Cancelar</button>
          <button type="button" disabled={pendente}
            onClick={() => iniciar(async () => {
              const r = await editarTurma(turmaId, novoNome, novaSerie);
              if (r.ok) setEditando(false); else setErro(r.erro);
            })}
            className="rounded-lg bg-[#1e3a5f] py-2 text-sm font-bold text-white disabled:opacity-60">
            {pendente ? "Salvando..." : "Salvar"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-2">
      <button type="button" onClick={() => setEditando(true)}
        className="rounded-lg border border-[#fde68a] bg-[#fffbeb] py-2 text-sm font-bold text-[#a16207] hover:bg-[#fef3c7]">
        ✏️ Editar
      </button>
      {podeExcluir ? (
        <button type="button" disabled={pendente}
          onClick={() => {
            const ok = window.confirm(
              `Excluir a turma "${nome}"?\n\nOs ${totalAlunos} alunos dela, os PINs, o XP das trilhas e as presenças serão apagados aqui no ItaGame. Isso não pode ser desfeito.\n\nNa Sala Alunos Conectados os alunos continuam com o XP deles.`
            );
            if (ok) iniciar(() => excluirTurma(turmaId));
          }}
          className="rounded-lg border border-[#fecaca] bg-[#fef2f2] py-2 text-sm font-bold text-[#dc2626] hover:bg-[#fee2e2] disabled:opacity-60">
          🗑️ Excluir
        </button>
      ) : <span />}
    </div>
  );
}
