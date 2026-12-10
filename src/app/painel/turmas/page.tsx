import Link from "next/link";
import { exigirAssinaturaAtiva } from "@/lib/acessoDados";
import { prisma } from "@/lib/prisma";
import { filtroTurmas } from "@/lib/turmasColaborador";
import AcoesTurmaCliente from "./AcoesTurmaCliente";

// Turmas e alunos no estilo da plataforma ITA (10/12/2026): um cartão por turma.

export default async function PaginaTurmas() {
  const sessao = await exigirAssinaturaAtiva();

  const turmas = await prisma.turma.findMany({
    where: { professorId: sessao.userId, ...filtroTurmas(sessao) },
    orderBy: { nome: "asc" },
    include: { _count: { select: { alunos: true, salasAoVivo: true, salasCaboGuerra: true } } },
  });

  // Frequência dos últimos 30 dias (presente + justificada sobre o total marcado)
  const desde = new Date(Date.now() - 30 * 24 * 3600 * 1000);
  const presencas = turmas.length
    ? await prisma.presenca.groupBy({
        by: ["turmaId", "status"],
        where: { turmaId: { in: turmas.map((t) => t.id) }, data: { gte: desde } },
        _count: { _all: true },
      })
    : [];
  const frequencia = new Map<string, number | null>();
  for (const t of turmas) {
    const linhas = presencas.filter((p) => p.turmaId === t.id);
    const total = linhas.reduce((s, l) => s + l._count._all, 0);
    const bons = linhas.filter((l) => l.status !== "falta").reduce((s, l) => s + l._count._all, 0);
    frequencia.set(t.id, total ? Math.round((bons / total) * 100) : null);
  }
  const podeExcluir = sessao.colaborador?.acessoRestrito !== "enfermagem";

  return (
    <main className="px-4 pb-12 pt-6 sm:px-8 lg:pt-8">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl font-extrabold text-[#1e3a5f]">Turmas e Alunos</h1>
          <Link href="/painel/turmas/nova"
            className="rounded-xl bg-[#1e3a5f] px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#162d4a]">
            ＋ Nova Turma
          </Link>
        </div>

        {turmas.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-neutral-300 bg-white p-10 text-center">
            <p className="text-3xl">🏫</p>
            <p className="mt-2 font-semibold text-neutral-700">Nenhuma turma ainda</p>
            <p className="mt-1 text-sm text-neutral-500">Crie sua primeira turma e monte a lista de alunos.</p>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {turmas.map((t) => {
              const freq = frequencia.get(t.id) ?? null;
              const jogos = t._count.salasAoVivo + t._count.salasCaboGuerra;
              return (
                <div key={t.id} className="overflow-hidden rounded-2xl bg-white shadow-md ring-1 ring-black/5">
                  <div className="h-2.5 bg-gradient-to-r from-[#1e3a5f] to-[#f5a623]" />
                  <div className="p-6">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="truncate text-lg font-extrabold uppercase text-[#1e3a5f]">{t.nome}</h2>
                        <p className="truncate text-sm uppercase text-neutral-500">{t.serie}</p>
                        <p className="text-xs text-neutral-400">criada em {t.criadaEm.getFullYear()}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-3xl font-extrabold leading-none text-[#1e3a5f]">{t._count.alunos}</p>
                        <p className="text-xs text-neutral-400">alunos</p>
                      </div>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-3">
                      <div className="rounded-xl bg-[#f8fafc] py-3 text-center">
                        <p className={`text-xl font-extrabold ${freq === null ? "text-neutral-300" : freq >= 75 ? "text-[#16a34a]" : "text-[#dc2626]"}`}>
                          {freq === null ? "—" : `${freq}%`}
                        </p>
                        <p className="text-xs text-neutral-500">Frequência</p>
                      </div>
                      <div className="rounded-xl bg-[#f8fafc] py-3 text-center">
                        <p className={`text-xl font-extrabold ${jogos ? "text-[#1e3a5f]" : "text-neutral-300"}`}>{jogos || "—"}</p>
                        <p className="text-xs text-neutral-500">Jogos ao vivo</p>
                      </div>
                    </div>

                    <Link href={`/painel/turmas/${t.id}`}
                      className="mt-5 block rounded-xl bg-[#e5e9f0] py-3 text-center text-sm font-bold text-[#1e3a5f] hover:bg-[#d8dee8]">
                      Ver Turma →
                    </Link>
                    <div className="mt-3">
                      <AcoesTurmaCliente turmaId={t.id} nome={t.nome} serie={t.serie} totalAlunos={t._count.alunos} podeExcluir={podeExcluir} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
