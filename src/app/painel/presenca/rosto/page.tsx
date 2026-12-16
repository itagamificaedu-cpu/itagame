import Link from "next/link";
import { exigirAssinaturaAtiva } from "@/lib/acessoDados";
import { prisma } from "@/lib/prisma";
import { hojeFortaleza, paraData, dataPorExtenso } from "@/lib/datasPresenca";
import RostoCliente from "./RostoCliente";

// Chamada por rosto (16/12/2026): cadastrar o rosto (com autorização dos pais) e fazer a chamada pela câmera.

export default async function PaginaChamadaRosto({ searchParams }: { searchParams: Promise<{ turma?: string }> }) {
  const sessao = await exigirAssinaturaAtiva();
  const { turma: turmaParam } = await searchParams;
  if (sessao.colaborador) {
    return (
      <main className="px-6 py-10">
        <p className="text-neutral-600">Este acesso não faz chamada.</p>
      </main>
    );
  }
  const hoje = hojeFortaleza();
  const turmas = await prisma.turma.findMany({
    where: { professorId: sessao.userId },
    orderBy: { nome: "asc" },
    select: { id: true, nome: true, _count: { select: { alunos: true } } },
  });
  const turma = turmas.find((t) => t.id === turmaParam) ?? null;
  const alunos = turma
    ? await prisma.aluno.findMany({
        where: { turmaId: turma.id },
        orderBy: { nome: "asc" },
        select: {
          id: true,
          nome: true,
          rosto: { select: { alunoId: true } },
          presencas: { where: { data: paraData(hoje) }, select: { status: true, origem: true, registradaEm: true } },
        },
      })
    : [];

  return (
    <main className="px-4 pb-12 pt-6 sm:px-8 lg:pt-8">
      <div className="mx-auto max-w-5xl">
        <Link href={`/painel/presenca${turma ? `?turma=${turma.id}` : ""}`} className="text-sm font-semibold text-[#1e3a5f]">
          ← Presença
        </Link>
        <h1 className="mt-2 text-2xl font-extrabold text-[#1e3a5f]">🙂 Chamada por rosto</h1>
        <p className="text-sm text-neutral-500">
          O aluno para na frente da câmera, pisca e fica presente hoje. A foto nunca é guardada: só uma sequência de números que representa o rosto.
        </p>

        <form className="mt-5 flex flex-wrap items-end gap-3 rounded-xl bg-white p-4 shadow-sm">
          <label className="min-w-[200px] flex-1 text-sm font-semibold text-[#1e3a5f]">
            Turma
            <select name="turma" defaultValue={turma?.id ?? ""} className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm">
              <option value="" disabled>
                Escolha a turma
              </option>
              {turmas.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nome} ({t._count.alunos} alunos)
                </option>
              ))}
            </select>
          </label>
          <button className="rounded-lg bg-[#1e3a5f] px-5 py-2 text-sm font-bold text-white hover:bg-[#162d4a]">Abrir</button>
          <a
            href="/termo-autorizacao-rosto.pdf"
            target="_blank"
            rel="noreferrer"
            className="rounded-lg border border-[#f5a623] px-4 py-2 text-sm font-bold text-[#b7791f] hover:bg-[#f5a623]/10"
          >
            📄 Termo para os pais
          </a>
        </form>

        {!turma ? (
          <div className="mt-6 rounded-xl border border-dashed border-neutral-300 bg-white p-10 text-center text-sm text-neutral-500">
            Escolha a turma para cadastrar os rostos ou fazer a chamada.
          </div>
        ) : (
          <RostoCliente
            key={turma.id}
            turmaId={turma.id}
            dia={dataPorExtenso(hoje)}
            hoje={hoje}
            alunos={alunos.map((a) => ({
              id: a.id,
              nome: a.nome,
              temRosto: !!a.rosto,
              status: a.presencas[0]?.status ?? null,
              origem: a.presencas[0]?.origem ?? null,
              hora: a.presencas[0]?.registradaEm.toISOString() ?? null,
            }))}
          />
        )}
      </div>
    </main>
  );
}
