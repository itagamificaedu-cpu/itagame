import Link from "next/link";
import { exigirAssinaturaAtiva } from "@/lib/acessoDados";
import { prisma } from "@/lib/prisma";
import FormularioPlano from "./FormularioPlano";
import { nomeDaTurma } from "@/lib/registroAula";

export default async function PaginaPlanoAula({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const sessao = await exigirAssinaturaAtiva();
  const { id } = await searchParams;

  if (sessao.colaborador) {
    return (
      <main className="px-6 py-10">
        <p className="text-neutral-600">Este acesso não faz registro de aula.</p>
      </main>
    );
  }

  const [turmas, plano] = await Promise.all([
    prisma.turma.findMany({ where: { professorId: sessao.userId }, orderBy: { nome: "asc" }, select: { id: true, nome: true, serie: true } }),
    id
      ? prisma.planoAula.findFirst({
          where: { id, professorId: sessao.userId },
          select: {
            id: true,
            nome: true,
            disciplina: true,
            turmaIds: true,
            itens: { orderBy: { ordem: "asc" }, select: { ordem: true, periodo: true, conteudo: true, subconteudo: true } },
          },
        })
      : null,
  ]);

  return (
    <main className="px-4 pb-12 pt-6 sm:px-8 lg:pt-8">
      <div className="mx-auto max-w-4xl">
        <Link href="/painel/registro-aula" className="text-sm font-semibold text-[#1e3a5f] hover:underline">
          ← Registro da aula
        </Link>
        <h1 className="mt-2 text-2xl font-extrabold text-[#1e3a5f]">{plano ? "Editar plano de aulas" : "Novo plano de aulas"}</h1>
        <p className="max-w-2xl text-justify text-sm text-neutral-500">
          Um plano para cada disciplina. Marque as turmas que têm essa mesma aula e cole as linhas do seu plano anual,
          na ordem em que as aulas acontecem.
        </p>

        <FormularioPlano
          turmas={turmas.map((t) => ({ id: t.id, nome: nomeDaTurma(t) }))}
          plano={plano ? { id: plano.id, nome: plano.nome, disciplina: plano.disciplina, turmaIds: plano.turmaIds } : null}
        />

        {plano && plano.itens.length > 0 && (
          <section className="mt-6 rounded-xl bg-white p-6 shadow-sm">
            <h2 className="font-bold text-[#1e3a5f]">Aulas deste plano ({plano.itens.length})</h2>
            <ol className="mt-3 space-y-1 text-sm text-neutral-700">
              {plano.itens.map((i) => (
                <li key={i.ordem}>
                  <span className="font-semibold text-[#1e3a5f]">{i.ordem}ª</span>
                  {i.periodo ? ` · ${i.periodo}` : ""} · {i.conteudo} · {i.subconteudo}
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </main>
  );
}
