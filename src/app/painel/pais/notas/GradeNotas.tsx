"use client";

import { useState, useTransition } from "react";
import { lancarNotas } from "@/app/actions/pais";

type Avaliacao = { disciplina: string; avaliacao: string; data: string; tipo: string; valores: Record<string, number> };
const campo = "rounded-lg border border-neutral-200 px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400";

export default function GradeNotas({ turmaId, alunos, avaliacoes, disciplinas, hoje }: { turmaId: string; alunos: { id: string; nome: string }[]; avaliacoes: Avaliacao[]; disciplinas: string[]; hoje: string }) {
  const [disciplina, setDisciplina] = useState(disciplinas[0] ?? "");
  const [avaliacao, setAvaliacao] = useState("");
  const [data, setData] = useState(hoje);
  const [tipo, setTipo] = useState("semanal");
  const [valores, setValores] = useState<Record<string, string>>({});
  const [avisar, setAvisar] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [pendente, iniciar] = useTransition();

  function abrir(a: Avaliacao) {
    setDisciplina(a.disciplina); setAvaliacao(a.avaliacao); setData(a.data); setTipo(a.tipo);
    setValores(Object.fromEntries(Object.entries(a.valores).map(([k, v]) => [k, String(v).replace(".", ",")])));
    setMsg(null);
  }
  function colar(indice: number, texto: string) {
    const linhas = texto.split(/\r?\n/).map((l) => l.split("\t").pop()!.trim()).filter((l, i, arr) => l || i < arr.length - 1);
    if (linhas.length < 2) return false;
    setValores((v) => {
      const novo = { ...v };
      linhas.forEach((l, i) => { const a = alunos[indice + i]; if (a) novo[a.id] = l; });
      return novo;
    });
    return true;
  }
  const preenchidas = alunos.filter((a) => (valores[a.id] ?? "").trim()).length;

  return (
    <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_280px]">
      <div className="rounded-xl bg-white p-4 shadow-sm">
        <div className="mb-2 flex gap-2">
          {[["semanal", "📅 Nota semanal"], ["mensal", "🗓️ Nota mensal"]].map(([v, r]) => (
            <button key={v} type="button" onClick={() => setTipo(v)} className={`flex-1 rounded-lg px-3 py-2 text-sm font-bold ${tipo === v ? "bg-[#f5a623] text-white" : "bg-[#f0f4f8] text-[#1e3a5f]"}`}>{r}</button>
          ))}
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          <input list="disciplinas" value={disciplina} onChange={(e) => setDisciplina(e.target.value)} placeholder="Disciplina (ex.: MATEMÁTICA)" className={`${campo} uppercase`} />
          <datalist id="disciplinas">{disciplinas.map((d) => <option key={d} value={d} />)}</datalist>
          <input value={avaliacao} onChange={(e) => setAvaliacao(e.target.value)} placeholder={tipo === "semanal" ? "Nome (ex.: Semana 1)" : "Nome (ex.: Mensal de março)"} className={campo} />
          <input type="date" value={data} onChange={(e) => setData(e.target.value)} className={campo} />
        </div>
        <table className="mt-3 w-full text-sm">
          <tbody>
            {alunos.map((a, i) => (
              <tr key={a.id} className="border-t border-neutral-100">
                <td className="w-8 py-1.5 text-xs text-neutral-400">{i + 1}</td>
                <td className="py-1.5 text-neutral-800">{a.nome}</td>
                <td className="w-24 py-1.5">
                  <input
                    value={valores[a.id] ?? ""}
                    inputMode="decimal"
                    onChange={(e) => setValores((v) => ({ ...v, [a.id]: e.target.value }))}
                    onPaste={(e) => { if (colar(i, e.clipboardData.getData("text"))) e.preventDefault(); }}
                    className={`${campo} w-20 text-center font-bold`}
                    placeholder="—"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <label className="mt-3 flex items-center gap-2 text-sm text-neutral-700">
          <input type="checkbox" checked={avisar} onChange={(e) => setAvisar(e.target.checked)} /> Avisar os pais que a nota saiu
        </label>
        <button
          disabled={pendente}
          onClick={() => iniciar(async () => {
            const r = await lancarNotas(turmaId, { disciplina, avaliacao, data, tipo, avisar, notas: alunos.map((a) => ({ alunoId: a.id, valor: valores[a.id] ?? "" })) });
            setMsg(r.ok ? { ok: true, t: r.mensagem ?? "Salvo." } : { ok: false, t: r.erro });
          })}
          className="mt-3 w-full rounded-lg bg-[#1e3a5f] py-2.5 text-sm font-bold text-white disabled:opacity-60"
        >
          {pendente ? "Salvando…" : `Salvar ${preenchidas} nota(s)`}
        </button>
        {msg && <p className={`mt-2 text-sm ${msg.ok ? "text-[#16a34a]" : "text-[#dc2626]"}`}>{msg.t}</p>}
      </div>
      <div className="rounded-xl bg-white p-4 shadow-sm">
        <p className="font-bold text-[#1e3a5f]">Avaliações lançadas</p>
        {avaliacoes.length === 0 && <p className="mt-1 text-sm text-neutral-500">Nenhuma ainda nesta turma.</p>}
        <ul className="mt-2 space-y-1.5">
          {avaliacoes.map((a) => (
            <li key={`${a.disciplina}${a.avaliacao}${a.data}`}>
              <button onClick={() => abrir(a)} className="w-full rounded-lg bg-[#f0f4f8] px-3 py-2 text-left text-xs hover:bg-[#fef3c7]">
                <b className="text-[#1e3a5f]">{a.disciplina}</b> · {a.avaliacao} <span className="rounded bg-white px-1 text-[10px] font-bold text-[#f5a623]">{a.tipo === "semanal" ? "SEMANAL" : "MENSAL"}</span>
                <span className="block text-neutral-500">{a.data.split("-").reverse().join("/")} · {Object.keys(a.valores).length} nota(s)</span>
              </button>
            </li>
          ))}
        </ul>
        <button onClick={() => { setAvaliacao(""); setValores({}); setMsg(null); }} className="mt-3 w-full rounded-lg bg-white py-2 text-sm font-bold text-[#1e3a5f] ring-1 ring-neutral-200">➕ Avaliação nova</button>
      </div>
    </div>
  );
}
