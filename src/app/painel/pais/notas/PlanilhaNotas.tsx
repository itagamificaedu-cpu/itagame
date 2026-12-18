"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { salvarCelulaNota } from "@/app/actions/pais";

// Planilha da turma (18/12/2026): fica no TOPO da tela de lançar notas e já serve para lançar.
// Em cada bimestre: Sem (nota semanal), Men (nota mensal) e Bim (nota do bimestre, que vai para
// o boletim). Digita na caixinha e sai dela: salva sozinho. A regra oficial que junta semanal +
// mensal ainda não saiu; por enquanto o Bim é a média de todas as notas do bimestre.
// O boletim dos pais NÃO mostra semanal/mensal, só os bimestres.

type Nota = { alunoId: string; disciplina: string; tipo: string; data: string; valor: number };

const DISCIPLINAS_PADRAO = ["ARTE", "CIÊNCIAS", "EDUCAÇÃO FÍSICA", "ENSINO RELIGIOSO", "GEOGRAFIA", "HISTÓRIA", "LÍNGUA INGLESA", "LÍNGUA PORTUGUESA", "MATEMÁTICA"];
const media = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const fmt = (n: number | null) => (n === null ? "" : n.toFixed(1).replace(".", ","));
const cor = (n: number | null) => (n === null ? "" : n >= 6 ? "#1e3a5f" : "#dc2626");
const bimestreDe = (d: string) => Math.floor((Number(d.slice(5, 7)) - 1) / 3);

export default function PlanilhaNotas({ turmaId, alunos, notas, disciplinas, disc, ano }: { turmaId: string; alunos: { id: string; nome: string }[]; notas: Nota[]; disciplinas: string[]; disc?: string; ano: string }) {
  const router = useRouter();
  const lista = [...new Set([...DISCIPLINAS_PADRAO, ...disciplinas])].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const disciplina = disc && lista.includes(disc) ? disc : lista[0];
  const doAno = notas.filter((n) => n.disciplina === disciplina && n.data.startsWith(ano));
  const [editando, setEditando] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<Record<string, "salvando" | "ok" | "erro">>({});
  const [erro, setErro] = useState("");
  const [, iniciar] = useTransition();

  function salvar(chave: string, alunoId: string, bimestre: number, tipo: string, original: string) {
    const valor = editando[chave];
    if (valor === undefined || valor.trim() === original) return;
    setStatus((s) => ({ ...s, [chave]: "salvando" }));
    iniciar(async () => {
      const r = await salvarCelulaNota(turmaId, { alunoId, disciplina, ano: Number(ano), bimestre, tipo, valor });
      setStatus((s) => ({ ...s, [chave]: r.ok ? "ok" : "erro" }));
      setErro(r.ok ? "" : r.erro);
      if (r.ok) {
        setEditando((e) => { const n = { ...e }; delete n[chave]; return n; });
        router.refresh();
      }
    });
  }

  const caixa = "h-8 w-12 rounded-md text-center text-sm ring-1 ring-neutral-200 outline-none focus:ring-2 focus:ring-[#f5a623]";

  return (
    <div className="mt-4 rounded-xl bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-lg font-extrabold text-[#1e3a5f]">📊 Planilha da turma · {ano}</p>
        <form className="ml-auto flex items-center gap-2">
          <input type="hidden" name="turma" value={turmaId} />
          <select name="disc" defaultValue={disciplina} onChange={(e) => e.currentTarget.form?.requestSubmit()} className="rounded-lg border border-neutral-200 px-3 py-2 text-sm font-bold text-[#1e3a5f]">
            {lista.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </form>
      </div>
      <p className="mt-1 text-justify text-xs text-neutral-500">
        Digite a nota na caixinha e clique fora: salva sozinho. <b>Sem</b> = nota semanal · <b>Men</b> = nota mensal ·{" "}
        <b className="text-[#b45309]">Bim</b> = nota do bimestre, a que vai para o boletim. A regra oficial que junta semanal e mensal
        ainda não foi definida: por enquanto o Bim é a média das notas do bimestre.
      </p>
      {erro && <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">{erro}</p>}
      <div className="mt-3 overflow-x-auto">
        <table className="w-full border-collapse text-center text-sm">
          <thead>
            <tr className="bg-[#1e3a5f] text-white">
              <th rowSpan={2} className="px-3 py-2 text-left">Aluno</th>
              {[1, 2, 3, 4].map((b) => <th key={b} colSpan={3} className="border-l border-white/20 px-2 py-1.5">{b}º Bimestre</th>)}
              <th rowSpan={2} className="border-l border-white/20 px-2">Média</th>
            </tr>
            <tr className="bg-[#2b4c75] text-[11px] text-white/90">
              {[1, 2, 3, 4].flatMap((b) => [
                <th key={`${b}s`} className="border-l border-white/20 px-1 py-1">Sem</th>,
                <th key={`${b}m`} className="px-1">Men</th>,
                <th key={`${b}b`} className="px-1 text-[#f5a623]">Bim</th>,
              ])}
            </tr>
          </thead>
          <tbody>
            {alunos.map((a, i) => {
              const minhas = doAno.filter((n) => n.alunoId === a.id);
              const bims = [0, 1, 2, 3].map((b) => {
                const doBim = minhas.filter((n) => bimestreDe(n.data) === b);
                const sem = doBim.filter((n) => n.tipo === "semanal").map((n) => n.valor);
                const men = doBim.filter((n) => n.tipo !== "semanal").map((n) => n.valor);
                return { sem, men, bim: media(doBim.map((n) => n.valor)) };
              });
              const final = media(bims.map((b) => b.bim).filter((x): x is number => x !== null));
              const celula = (b: number, tipo: string, valores: number[]) => {
                const chave = `${a.id}|${b}|${tipo}`;
                const original = fmt(media(valores));
                const st = status[chave];
                if (valores.length > 1) {
                  return <span title="Várias notas: corrija em Lançar nota" className={`${caixa} inline-flex items-center justify-center bg-neutral-100 font-semibold`} style={{ color: cor(media(valores)) }}>{original}</span>;
                }
                return (
                  <input
                    value={editando[chave] ?? original}
                    inputMode="decimal"
                    onChange={(e) => setEditando((x) => ({ ...x, [chave]: e.target.value }))}
                    onBlur={() => salvar(chave, a.id, b + 1, tipo, original)}
                    onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
                    className={`${caixa} font-semibold ${st === "erro" ? "bg-red-50 ring-red-400" : st === "salvando" ? "bg-amber-50" : "bg-white"}`}
                    style={{ color: cor(valores.length ? valores[0] : null) }}
                  />
                );
              };
              return (
                <tr key={a.id} className={`border-b border-neutral-200 ${i % 2 ? "bg-[#f0f4f8]" : "bg-white"}`}>
                  <td className="px-3 py-1.5 text-left font-semibold text-neutral-800">{a.nome}</td>
                  {bims.flatMap((b, j) => [
                    <td key={`${j}s`} className="border-l border-neutral-200 px-1 py-1.5">{celula(j, "semanal", b.sem)}</td>,
                    <td key={`${j}m`} className="px-1 py-1.5">{celula(j, "mensal", b.men)}</td>,
                    <td key={`${j}b`} className="px-1 py-1.5">
                      <span className={`${caixa} inline-flex items-center justify-center bg-[#fef3c7] font-extrabold`} style={{ color: cor(b.bim) }}>{fmt(b.bim)}</span>
                    </td>,
                  ])}
                  <td className="border-l border-neutral-200 px-2 py-1.5">
                    <span className={`${caixa} inline-flex items-center justify-center bg-[#e8eef6] font-extrabold`} style={{ color: cor(final) }}>{fmt(final)}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
