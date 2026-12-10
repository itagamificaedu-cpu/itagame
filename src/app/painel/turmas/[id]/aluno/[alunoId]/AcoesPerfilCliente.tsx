"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { editarAluno, transferirAluno } from "@/app/actions/turmas";

// Botões do topo do perfil: Carteirinha, Transferir Turma e Editar.
export default function AcoesPerfilCliente({
  turmaId,
  alunoId,
  nome,
  outrasTurmas,
}: {
  turmaId: string;
  alunoId: string;
  nome: string;
  outrasTurmas: { id: string; nome: string; serie: string }[];
}) {
  const [modo, setModo] = useState<null | "editar" | "transferir">(null);
  const [novoNome, setNovoNome] = useState(nome);
  const [destino, setDestino] = useState(outrasTurmas[0]?.id ?? "");
  const [erro, setErro] = useState("");
  const [pendente, iniciar] = useTransition();

  return (
    <div className="flex flex-col items-stretch gap-3 sm:items-end">
      <div className="flex flex-wrap gap-2">
        <Link href={`/painel/turmas/${turmaId}/aluno/${alunoId}/carteirinha`}
          className="rounded-xl bg-[#1e3a5f] px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#162d4a]">
          🪪 Carteirinha
        </Link>
        <button type="button" onClick={() => { setModo(modo === "transferir" ? null : "transferir"); setErro(""); }}
          className="rounded-xl bg-[#f5a623] px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#e0951a]">
          🔄 Transferir Turma
        </button>
        <button type="button" onClick={() => { setModo(modo === "editar" ? null : "editar"); setErro(""); }}
          className="rounded-xl border border-neutral-300 bg-white px-5 py-3 text-sm font-bold text-neutral-700 hover:bg-neutral-50">
          ✏️ Editar
        </button>
      </div>

      {modo === "editar" && (
        <div className="flex w-full max-w-md gap-2">
          <input value={novoNome} onChange={(e) => setNovoNome(e.target.value)}
            className="flex-1 rounded-lg border border-neutral-300 px-3 py-2 text-sm" />
          <button type="button" disabled={pendente}
            onClick={() => iniciar(async () => {
              const r = await editarAluno(turmaId, alunoId, novoNome);
              if (r.ok) setModo(null); else setErro(r.erro);
            })}
            className="rounded-lg bg-[#1e3a5f] px-4 py-2 text-sm font-bold text-white disabled:opacity-60">
            {pendente ? "..." : "Salvar"}
          </button>
        </div>
      )}

      {modo === "transferir" && (
        outrasTurmas.length === 0 ? (
          <p className="text-sm text-neutral-500">Você não tem outra turma para onde passar o aluno.</p>
        ) : (
          <div className="flex w-full max-w-md gap-2">
            <select value={destino} onChange={(e) => setDestino(e.target.value)}
              className="flex-1 rounded-lg border border-neutral-300 px-3 py-2 text-sm">
              {outrasTurmas.map((t) => <option key={t.id} value={t.id}>{t.nome} ({t.serie})</option>)}
            </select>
            <button type="button" disabled={pendente}
              onClick={() => {
                const alvo = outrasTurmas.find((t) => t.id === destino);
                if (!alvo || !window.confirm(`Passar ${nome} para a turma ${alvo.nome}?\n\nAs presenças vão junto. Na Sala Alunos Conectados ele continua na turma de lá.`)) return;
                iniciar(async () => {
                  const r = await transferirAluno(turmaId, alunoId, destino);
                  if (r && !r.ok) setErro(r.erro);
                });
              }}
              className="rounded-lg bg-[#f5a623] px-4 py-2 text-sm font-bold text-white disabled:opacity-60">
              {pendente ? "..." : "Transferir"}
            </button>
          </div>
        )
      )}
      {erro && <p className="text-sm text-red-600">{erro}</p>}
    </div>
  );
}
