import Link from "next/link";
import { exigirAssinaturaAtiva, getUsuarioAtual } from "@/lib/acessoDados";
import { buscarResultadosCorretor } from "@/lib/corretor";

// Desempenho acadêmico (10/12/2026), trazido do ITA: lê as notas do Corretor de Provas.
function media(ns: number[]) {
  return ns.length ? ns.reduce((s, n) => s + n, 0) / ns.length : 0;
}
function agrupar<T>(lista: T[], chave: (x: T) => string) {
  const m = new Map<string, T[]>();
  for (const x of lista) {
    const k = chave(x).trim() || "—";
    m.set(k, [...(m.get(k) ?? []), x]);
  }
  return m;
}

export default async function PaginaDesempenho({ searchParams }: { searchParams: Promise<{ turma?: string }> }) {
  const sessao = await exigirAssinaturaAtiva();
  const usuario = await getUsuarioAtual();
  const { turma } = await searchParams;
  const busca = await buscarResultadosCorretor({ todos: sessao.papel === "ita_owner", email: usuario?.email ?? "" });
  const todos = busca.ok ? busca.resultados : [];
  const turmas = [...new Set(todos.map((r) => r.turma.trim()).filter(Boolean))].sort();
  const lista = turma ? todos.filter((r) => r.turma.trim() === turma) : todos;

  const notas = lista.map((r) => r.nota);
  const porTurma = [...agrupar(lista, (r) => r.turma)].map(([t, rs]) => ({ t, m: media(rs.map((r) => r.nota)), n: rs.length })).sort((a, b) => b.m - a.m);
  const porDisciplina = [...agrupar(lista, (r) => r.disciplina.toUpperCase())].map(([d, rs]) => ({ d, m: media(rs.map((r) => r.nota)), n: rs.length })).sort((a, b) => b.m - a.m);
  // Como no ITA: cada aluno conta uma vez, pela média das provas dele.
  const porAluno = [...agrupar(lista, (r) => `${r.aluno.trim().toUpperCase()}|${r.turma.trim()}`)].map(([, rs]) => ({
    aluno: rs[0].aluno, turma: rs[0].turma, nota: media(rs.map((r) => r.nota)), provas: rs.map((r) => r.avaliacao),
  }));
  const risco = porAluno.filter((r) => r.nota < 5).sort((a, b) => a.nota - b.nota);
  const cor = (m: number) => (m >= 7 ? "#1e3a5f" : m >= 5 ? "#f5a623" : "#e74c3c");

  return (
    <main className="px-4 pb-12 pt-6 sm:px-8 lg:pt-8">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-extrabold text-[#1e3a5f]">📊 Desempenho Acadêmico</h1>
          <Link href="/painel/corretor" className="rounded-xl bg-[#1e3a5f] px-4 py-2.5 text-sm font-bold text-white">📋 Resultados por prova</Link>
        </div>

        <form className="mt-5 flex flex-wrap items-center gap-3">
          <span className="rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#1e3a5f] shadow-sm">🖥️ Prova online (Corretor)</span>
          <select name="turma" defaultValue={turma ?? ""} className="min-w-[220px] flex-1 rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm shadow-sm">
            <option value="">Todas as turmas</option>
            {turmas.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <button className="rounded-xl bg-[#f5a623] px-5 py-2.5 text-sm font-bold text-white">Filtrar</button>
        </form>

        {!busca.ok && <p className="mt-6 rounded-xl bg-[#fef2f2] p-4 text-sm text-[#b91c1c]">{busca.erro}</p>}

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl bg-white p-5 text-center shadow-sm ring-1 ring-black/5"><p className="text-3xl font-extrabold text-[#1e3a5f]">{notas.length ? media(notas).toFixed(1) : "—"}</p><p className="text-sm text-neutral-500">Média geral</p></div>
          <div className="rounded-2xl bg-white p-5 text-center shadow-sm ring-1 ring-black/5"><p className="text-3xl font-extrabold text-[#16a34a]">{porAluno.filter((a) => a.nota >= 7).length}</p><p className="text-sm text-neutral-500">Aprovados (≥7)</p></div>
          <div className="rounded-2xl bg-white p-5 text-center shadow-sm ring-1 ring-black/5"><p className="text-3xl font-extrabold text-[#dc2626]">{risco.length}</p><p className="text-sm text-neutral-500">Em risco (&lt;5)</p></div>
          <div className="rounded-2xl bg-white p-5 text-center shadow-sm ring-1 ring-black/5"><p className="text-3xl font-extrabold text-[#f5a623]">{porAluno.length}</p><p className="text-sm text-neutral-500">Alunos com resultado</p></div>
        </div>

        <div className="mt-5 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">
          <p className="font-bold text-[#1e3a5f]">Média por turma</p>
          <div className="mt-4 flex h-56 items-end gap-2 border-b border-neutral-200">
            {porTurma.map((x) => (
              <div key={x.t} className="flex h-full flex-1 flex-col items-center justify-end" title={`${x.t}: ${x.m.toFixed(1)} (${x.n} alunos)`}>
                <span className="mb-1 text-[11px] font-bold text-[#1e3a5f]">{x.m.toFixed(1)}</span>
                <div className="w-full rounded-t-md" style={{ height: `${x.m * 9}%`, background: cor(x.m) }} />
              </div>
            ))}
          </div>
          <div className="mt-2 flex gap-2">
            {porTurma.map((x) => <span key={x.t} className="flex-1 truncate text-center text-[10px] text-neutral-500" title={x.t}>{x.t}</span>)}
          </div>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">
            <p className="font-bold text-[#1e3a5f]">Média por disciplina</p>
            <div className="mt-4 space-y-3">
              {porDisciplina.map((x) => (
                <div key={x.d}>
                  <div className="flex justify-between text-sm"><span className="text-neutral-700">{x.d}</span><b style={{ color: cor(x.m) }}>{x.m.toFixed(1)}</b></div>
                  <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-neutral-100"><div className="h-full rounded-full" style={{ width: `${x.m * 10}%`, background: cor(x.m) }} /></div>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">
            <p className="font-bold text-[#1e3a5f]">Alunos em risco (média abaixo de 5)</p>
            {risco.length === 0 ? <p className="mt-3 text-sm text-neutral-400">Nenhum aluno em risco. 🎉</p> : (
              <ul className="mt-3 max-h-80 divide-y divide-neutral-100 overflow-y-auto text-sm">
                {risco.map((r, i) => (
                  <li key={i} className="flex items-center justify-between gap-3 py-2">
                    <span className="min-w-0"><b className="block truncate text-neutral-800">{r.aluno}</b><span className="text-xs text-neutral-500">{r.turma} · média de {r.provas.length} prova(s)</span></span>
                    <b className="text-[#dc2626]">{r.nota.toFixed(1)}</b>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
