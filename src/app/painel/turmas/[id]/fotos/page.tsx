import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirAssinaturaAtiva } from "@/lib/acessoDados";
import { prisma } from "@/lib/prisma";
import { turmaOculta } from "@/lib/turmasColaborador";
import TirarFotosCliente from "./TirarFotosCliente";

// Tirar fotos da turma toda, um aluno depois do outro (10/12/2026).
export default async function PaginaFotosTurma({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sessao = await exigirAssinaturaAtiva();
  const turma = await prisma.turma.findUnique({
    where: { id },
    include: { alunos: { orderBy: { nome: "asc" }, select: { id: true, nome: true, foto: true } } },
  });
  if (!turma || turma.professorId !== sessao.userId || turmaOculta(sessao, turma)) notFound();

  return (
    <main className="px-4 pb-12 pt-6 sm:px-8 lg:pt-8">
      <div className="mx-auto max-w-6xl">
        <Link href={`/painel/turmas/${turma.id}`} className="text-sm font-semibold text-[#1e3a5f] hover:underline">← {turma.nome}</Link>
        <h1 className="mt-2 text-2xl font-extrabold text-[#1e3a5f]">📷 Tirar fotos da turma</h1>
        <p className="mb-6 text-sm text-neutral-500">Coloque o rosto do aluno dentro do círculo e tire a foto. A tela já passa para o próximo aluno sem foto.</p>
        <TirarFotosCliente turmaId={turma.id} alunos={turma.alunos} />
      </div>
    </main>
  );
}
