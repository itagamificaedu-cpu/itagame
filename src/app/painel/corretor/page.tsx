import Link from "next/link";
import { exigirAssinaturaAtiva, getUsuarioAtual } from "@/lib/acessoDados";
import { acertosErros, agruparPorAvaliacao, buscarResultadosCorretor, URL_CORRETOR } from "@/lib/corretor";

// Resultados do Corretor de Provas dentro do ItaGame (10/12/2026), no lugar da aba do ITA.
export default async function PaginaResultadosCorretor({ searchParams }: { searchParams: Promise<{ av?: string; aluno?: string }> }) {
  const sessao = await exigirAssinaturaAtiva();
  const usuario = await getUsuarioAtual();
  const { av, aluno: alunoSel } = await searchParams;
  const busca = await buscarResultadosCorretor({ todos: sessao.papel === "ita_owner", email: usuario?.email ?? "" });
  const avaliacoes = busca.ok ? agruparPorAvaliacao(busca.resultados) : [];
  const atual = avaliacoes.find((a) => a.chave === av) ?? avaliacoes[0];
  const resultados = atual ? [...atual.resultados].sort((x, y) => x.aluno.localeCompare(y.aluno)) : [];
  const aprovados = resultados.filter((r) => r.nota >= 7).length;
  const risco = resultados.filter((r) => r.nota < 5).length;
  const detalhe = resultados.find((r) => `${r.aluno}|${r.turma}` === alunoSel);
  const linkAv = (chave: string, extra = "") => `/painel/corretor?av=${encodeURIComponent(chave)}${extra}`;

  return (
    <main className="px-4 pb-12 pt-6 sm:px-8 lg:pt-8">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-extrabold text-[#1e3a5f]">📋 Corretor de Provas · Resultados</h1>
          <div className="flex gap-2">
            <Link href="/painel/desempenho" className="rounded-xl border border-[#1e3a5f] bg-white px-4 py-2.5 text-sm font-bold text-[#1e3a5f]">📊 Desempenho</Link>
            <a href={URL_CORRETOR} target="_blank" rel="noopener noreferrer" className="rounded-xl bg-[#f5a623] px-4 py-2.5 text-sm font-bold text-white">Abrir o Corretor ↗</a>
          </div>
        </div>

        {!busca.ok && <p className="mt-6 rounded-xl bg-[#fef2f2] p-4 text-sm text-[#b91c1c]">{busca.erro}</p>}
        {busca.ok && avaliacoes.length === 0 && (
          <div className="mt-8 rounded-2xl border border-dashed border-neutral-300 bg-white p-10 text-center text-sm text-neutral-500">
            Nenhuma prova corrigida ainda no Corretor com o seu e-mail.
          </div>
        )}

        {/* Avaliações */}
        <div className="mt-6 flex flex-wrap gap-2">
          {avaliacoes.map((a) => (
            <Link key={a.chave} href={linkAv(a.chave)} scroll={false}
              className={`rounded-xl px-4 py-2.5 text-sm font-semibold shadow-sm ${a.chave === atual?.chave ? "bg-[#1e3a5f] text-white" : "bg-white text-neutral-700 hover:bg-[#eef2f8]"}`}>
              {a.titulo} {a.professor && <span className="text-xs opacity-60">({a.professor})</span>}
            </Link>
          ))}
        </div>

        {atual && (
          <>
            <div className="mt-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">
              <h2 className="text-xl font-extrabold text-[#1e3a5f]">{atual.titulo}</h2>
              <p className="mt-1 text-sm text-neutral-500">{atual.disciplina} · {atual.turmas.join(", ")} · {resultados.length} alunos{atual.professor ? ` · ${atual.professor}` : ""}</p>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl bg-white p-5 text-center shadow-sm ring-1 ring-black/5"><p className="text-3xl font-extrabold text-[#1e3a5f]">{atual.media.toFixed(1)}</p><p className="text-sm text-neutral-500">Média da turma</p></div>
              <div className="rounded-2xl bg-white p-5 text-center shadow-sm ring-1 ring-black/5"><p className="text-3xl font-extrabold text-[#16a34a]">{aprovados}</p><p className="text-sm text-neutral-500">Aprovados (≥7)</p></div>
              <div className="rounded-2xl bg-white p-5 text-center shadow-sm ring-1 ring-black/5"><p className="text-3xl font-extrabold text-[#dc2626]">{risco}</p><p className="text-sm text-neutral-500">Em risco (&lt;5)</p></div>
            </div>

            {/* Gráfico de notas por aluno */}
            <div className="mt-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">
              <p className="font-bold text-[#1e3a5f]">Notas por aluno</p>
              <div className="mt-4 flex h-40 items-end gap-[2px] border-b border-l border-neutral-200 pl-1">
                {resultados.map((r, i) => (
                  <div key={i} title={`${r.aluno}: ${r.nota.toFixed(1)}`} className="flex-1 rounded-t-sm"
                    style={{ height: `${Math.max(2, r.nota * 10)}%`, background: r.nota >= 7 ? "#1e3a5f" : r.nota >= 5 ? "#f5a623" : "#e74c3c", minWidth: 2 }} />
                ))}
              </div>
              <p className="mt-2 text-xs text-neutral-400">Azul: 7 ou mais · Laranja: de 5 a 6,9 · Vermelho: abaixo de 5. Passe o mouse para ver o nome.</p>
            </div>

            {/* Detalhe do aluno */}
            {detalhe && (() => {
              const { acertos, erros } = acertosErros(detalhe);
              const quadrados = detalhe.questoes_detalhe.length
                ? detalhe.questoes_detalhe.map((q) => q.acertou)
                : Array.from({ length: acertos + erros }, (_, i) => i < acertos);
              return (
                <div className="mt-4 rounded-2xl border-l-4 border-[#f5a623] bg-white p-6 shadow-sm ring-1 ring-black/5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-lg font-extrabold uppercase text-[#1e3a5f]">{detalhe.aluno}</p>
                      <p className="text-sm text-neutral-500">{detalhe.turma} · nota {detalhe.nota.toFixed(1)} · {detalhe.data}</p>
                    </div>
                    <Link href={linkAv(atual.chave)} scroll={false} className="text-sm text-neutral-500">✕ fechar</Link>
                  </div>
                  <p className="mt-3 text-sm"><b className="text-[#16a34a]">{acertos} acertos</b> · <b className="text-[#dc2626]">{erros} erros</b> · {acertos + erros ? Math.round((acertos / (acertos + erros)) * 100) : 0}%</p>
                  <p className="mt-3 text-xs font-bold text-neutral-500">Questão por questão</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {quadrados.map((ok, i) => (
                      <span key={i} className={`flex h-8 w-8 items-center justify-center rounded-md text-xs font-bold text-white ${ok ? "bg-[#27ae60]" : "bg-[#e74c3c]"}`}>{i + 1}</span>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* Tabela */}
            <div className="mt-4 overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-black/5">
              <p className="border-b border-neutral-100 p-5 font-bold text-[#1e3a5f]">Resultados por aluno <span className="text-xs font-normal text-neutral-400">(clique no nome para ver questão por questão)</span></p>
              <table className="w-full text-sm">
                <thead className="bg-[#f8fafc] text-left text-xs uppercase text-neutral-500">
                  <tr><th className="px-5 py-3">Aluno</th><th className="px-3 py-3">Turma</th><th className="px-3 py-3 text-right">Nota</th><th className="px-3 py-3 text-right">Acertos</th><th className="px-5 py-3">Questões</th></tr>
                </thead>
                <tbody>
                  {resultados.map((r, i) => {
                    const { acertos, erros } = acertosErros(r);
                    const quad = r.questoes_detalhe.length ? r.questoes_detalhe.map((q) => q.acertou) : Array.from({ length: acertos + erros }, (_, k) => k < acertos);
                    return (
                      <tr key={i} className="border-t border-neutral-100">
                        <td className="px-5 py-2.5"><Link href={linkAv(atual.chave, `&aluno=${encodeURIComponent(`${r.aluno}|${r.turma}`)}`)} scroll={false} className="font-medium text-[#1e3a5f] hover:underline">{r.aluno}</Link></td>
                        <td className="px-3 py-2.5 text-neutral-500">{r.turma}</td>
                        <td className={`px-3 py-2.5 text-right font-extrabold ${r.nota >= 7 ? "text-[#16a34a]" : r.nota >= 5 ? "text-[#a16207]" : "text-[#dc2626]"}`}>{r.nota.toFixed(1)}</td>
                        <td className="px-3 py-2.5 text-right text-neutral-600">{acertos}/{acertos + erros}</td>
                        <td className="px-5 py-2.5"><div className="flex flex-wrap gap-[2px]">{quad.map((ok, k) => <span key={k} className={`h-2.5 w-2.5 rounded-sm ${ok ? "bg-[#27ae60]" : "bg-[#e74c3c]"}`} />)}</div></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
