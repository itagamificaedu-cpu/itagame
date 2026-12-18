import Link from "next/link";
import { exigirAssinaturaAtiva } from "@/lib/acessoDados";
import { prisma } from "@/lib/prisma";
import { diaDe, hojeFortaleza } from "@/lib/datasPresenca";
import { nomeDaTurma } from "@/lib/registroAula";
import { podeVerTurma, turmasDoBoletim } from "@/lib/pais";
import GradeNotas from "./GradeNotas";
import PlanilhaNotas from "./PlanilhaNotas";

// Lançar notas oficiais por disciplina (18/12/2026). Não é um diário: só as notas
// que vão para o boletim dos pais. Pode digitar ou colar a coluna do Excel.
export default async function PaginaNotas({ searchParams }: { searchParams: Promise<{ turma?: string; disc?: string }> }) {
  const sessao = await exigirAssinaturaAtiva();
  if (sessao.colaborador) return <main className="px-6 py-10 text-neutral-600">Este acesso não lança notas.</main>;
  const { turma: turmaParam, disc } = await searchParams;
  const turmas = await turmasDoBoletim(sessao);
  const turma = turmas.find((t) => t.id === turmaParam) ?? turmas[0] ?? null;
  const ok = turma ? await podeVerTurma(sessao, turma.id) : false;
  const [alunos, notas] = ok && turma
    ? await Promise.all([
        prisma.aluno.findMany({ where: { turmaId: turma.id }, orderBy: { nome: "asc" }, select: { id: true, nome: true } }),
        prisma.notaOficial.findMany({ where: { turmaId: turma.id }, orderBy: { data: "desc" }, select: { alunoId: true, disciplina: true, avaliacao: true, tipo: true, data: true, valor: true } }),
      ])
    : [[], []];

  // Avaliações já lançadas, para abrir e corrigir.
  const mapa = new Map<string, { disciplina: string; avaliacao: string; data: string; tipo: string; valores: Record<string, number> }>();
  for (const n of notas) {
    const k = `${n.disciplina}|${n.avaliacao}|${diaDe(n.data)}`;
    const item = mapa.get(k) ?? { disciplina: n.disciplina, avaliacao: n.avaliacao, data: diaDe(n.data), tipo: n.tipo, valores: {} };
    item.valores[n.alunoId] = n.valor;
    mapa.set(k, item);
  }
  const avaliacoes = [...mapa.values()].slice(0, 40);
  const disciplinas = [...new Set(notas.map((n) => n.disciplina))].sort();

  return (
    <main className="px-4 pb-12 pt-6 sm:px-8 lg:pt-8">
      <div className="mx-auto max-w-5xl">
        <Link href={`/painel/pais${turma ? `?turma=${turma.id}` : ""}`} className="text-sm font-semibold text-[#1e3a5f] hover:underline">← Boletim e Pais</Link>
        <h1 className="mt-1 text-2xl font-extrabold text-[#1e3a5f]">📝 Lançar notas oficiais</h1>
        <p className="max-w-3xl text-justify text-sm text-neutral-500">
          Só as notas que vão para o boletim dos pais, por disciplina. Digite uma por uma ou copie a coluna de notas do Excel
          (na mesma ordem da lista) e cole no primeiro campo. Nota vazia apaga a nota daquele aluno.
        </p>
        <form className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-white p-4 shadow-sm">
          <label className="text-sm font-bold text-[#1e3a5f]">Turma</label>
          <select name="turma" defaultValue={turma?.id} className="min-w-[220px] flex-1 rounded-lg border border-neutral-200 px-3 py-2 text-sm">
            {turmas.map((t) => <option key={t.id} value={t.id}>{nomeDaTurma(t)}</option>)}
          </select>
          <button className="rounded-lg bg-[#1e3a5f] px-4 py-2 text-sm font-bold text-white">Abrir</button>
        </form>
        {turma && ok ? (
          <>
            <PlanilhaNotas turmaId={turma.id} alunos={alunos} notas={notas.map((n) => ({ ...n, data: diaDe(n.data) }))} disciplinas={disciplinas} disc={disc} ano={hojeFortaleza().slice(0, 4)} />
            <h2 className="mt-6 text-lg font-extrabold text-[#1e3a5f]">📝 Lançar várias notas de uma vez (ou colar do Excel)</h2>
            <GradeNotas turmaId={turma.id} alunos={alunos} avaliacoes={avaliacoes} disciplinas={disciplinas} hoje={hojeFortaleza()} />
          </>
        ) : (
          <p className="mt-6 rounded-xl bg-white p-8 text-center text-neutral-500">Escolha uma turma.</p>
        )}
      </div>
    </main>
  );
}
