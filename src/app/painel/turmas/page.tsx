import Link from "next/link";
import { exigirAssinaturaAtiva } from "@/lib/acessoDados";
import { prisma } from "@/lib/prisma";
import { filtroTurmas } from "@/lib/turmasColaborador";

export default async function PaginaTurmas() {
  const sessao = await exigirAssinaturaAtiva();

  const turmas = await prisma.turma.findMany({
    where: { professorId: sessao.userId, ...filtroTurmas(sessao) },
    orderBy: { criadaEm: "desc" },
    include: { _count: { select: { alunos: true } } },
  });

  return (
    <main className="min-h-screen bg-[#f0f4f8] px-6 py-10">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-between">
          <div>
            <Link href="/painel" className="text-sm font-semibold text-[#1e3a5f]">
              ← Voltar ao painel
            </Link>
            <h1 className="mt-2 text-2xl font-bold text-neutral-900">Minhas turmas</h1>
          </div>
          <Link
            href="/painel/turmas/nova"
            className="rounded-lg bg-[#1e3a5f] px-4 py-2 text-sm font-bold text-white hover:brightness-110"
          >
            + Nova turma
          </Link>
        </div>

        {turmas.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-neutral-300 bg-white p-8 text-center">
            <p className="text-3xl">🏫</p>
            <p className="mt-2 font-semibold text-neutral-700">Nenhuma turma ainda</p>
            <p className="mt-1 text-sm text-neutral-500">
              Crie sua primeira turma e monte a lista de alunos.
            </p>
          </div>
        ) : (
          <ul className="mt-8 space-y-3">
            {turmas.map((turma) => (
              <li key={turma.id}>
                <Link
                  href={`/painel/turmas/${turma.id}`}
                  className="flex items-center gap-4 rounded-xl border border-neutral-200 bg-white p-5 shadow-sm transition hover:border-[#1e3a5f] hover:bg-[#1e3a5f]/5"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1e3a5f]/10 text-xl">
                    🏫
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-neutral-900">{turma.nome}</p>
                    <p className="mt-0.5 text-sm text-neutral-500">
                      {turma.serie} · {turma._count.alunos}{" "}
                      {turma._count.alunos === 1 ? "aluno" : "alunos"}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
