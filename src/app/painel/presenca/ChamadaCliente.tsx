"use client";

import { useState, useTransition } from "react";
import { marcarPresenca } from "@/app/actions/presenca";

type Status = "presente" | "falta" | "justificada";
const BOTOES: { status: Status; rotulo: string; cor: string }[] = [
  { status: "presente", rotulo: "P", cor: "#27ae60" },
  { status: "falta", rotulo: "F", cor: "#e74c3c" },
  { status: "justificada", rotulo: "J", cor: "#f5a623" },
];

export default function ChamadaCliente({
  turmaId,
  dia,
  alunos,
  marcacoes,
}: {
  turmaId: string;
  dia: string;
  alunos: { id: string; nome: string }[];
  marcacoes: Record<string, { status: Status; origem: string }>;
}) {
  const [estado, setEstado] = useState<Record<string, Status | null>>(
    Object.fromEntries(alunos.map((a) => [a.id, marcacoes[a.id]?.status ?? null]))
  );
  const [, iniciar] = useTransition();
  const [erro, setErro] = useState("");

  function marcar(alunoId: string, status: Status) {
    const novo = estado[alunoId] === status ? null : status; // clicar de novo desmarca
    setEstado((e) => ({ ...e, [alunoId]: novo }));
    iniciar(async () => {
      try {
        await marcarPresenca(turmaId, alunoId, dia, novo);
        setErro("");
      } catch {
        setErro("Não foi possível salvar uma marcação. Confira a internet e tente de novo.");
      }
    });
  }

  if (alunos.length === 0) {
    return <p className="mt-6 rounded-xl bg-white p-6 text-sm text-neutral-500 shadow-sm">Essa turma ainda não tem alunos.</p>;
  }

  return (
    <section className="mt-6 rounded-xl bg-white p-4 shadow-sm sm:p-6">
      <p className="mb-3 text-xs text-neutral-500">P = presente · F = falta · J = falta justificada. Clique de novo para desmarcar.</p>
      {erro && <p className="mb-3 rounded-lg bg-red-50 p-2 text-sm text-red-700">{erro}</p>}
      <ul className="divide-y divide-neutral-100">
        {alunos.map((a, i) => (
          <li key={a.id} className="flex items-center justify-between gap-3 py-2">
            <span className="min-w-0 truncate text-sm text-[#2c3e50]">
              <span className="mr-2 inline-block w-6 text-right text-xs text-neutral-400">{i + 1}</span>
              {a.nome}
              {marcacoes[a.id]?.origem === "qr" && estado[a.id] === "presente" && (
                <span className="ml-2 rounded bg-[#1e3a5f]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#1e3a5f]">📷 carteirinha</span>
              )}
            </span>
            <span className="flex shrink-0 gap-1.5">
              {BOTOES.map((b) => {
                const ativo = estado[a.id] === b.status;
                return (
                  <button
                    key={b.status}
                    type="button"
                    onClick={() => marcar(a.id, b.status)}
                    className="h-9 w-9 rounded-lg border-2 text-sm font-extrabold transition"
                    style={ativo ? { background: b.cor, borderColor: b.cor, color: "#fff" } : { borderColor: "#e2e8f0", color: b.cor }}
                    aria-label={`${b.status} para ${a.nome}`}
                  >
                    {b.rotulo}
                  </button>
                );
              })}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
