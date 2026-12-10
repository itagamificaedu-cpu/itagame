import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { exigirAssinaturaAtiva, getUsuarioAtual } from "@/lib/acessoDados";
import { turmaOculta } from "@/lib/turmasColaborador";
import { situacaoNaSala } from "@/lib/integracaoSala";

// Turma do professor + código de cada aluno na Sala + nome da escola,
// usado no perfil do aluno e nas carteirinhas (10/12/2026).
export async function turmaComCodigos(turmaId: string) {
  const sessao = await exigirAssinaturaAtiva();
  const turma = await prisma.turma.findUnique({
    where: { id: turmaId },
    include: { alunos: { orderBy: { nome: "asc" } } },
  });
  if (!turma || turma.professorId !== sessao.userId || turmaOculta(sessao, turma)) notFound();

  const [sala, usuario] = await Promise.all([
    sessao.colaborador ? Promise.resolve(null) : situacaoNaSala(turma.id),
    getUsuarioAtual(),
  ]);
  const codigoNaSala = new Map<string, string>();
  if (sala?.ligada) for (const a of sala.alunos) if (a.itagame_aluno_id) codigoNaSala.set(a.itagame_aluno_id, a.codigo);

  let escola = sala?.ligada ? sala.turma.escola : null;
  if (!escola && usuario?.escolaId) {
    escola = (await prisma.escola.findUnique({ where: { id: usuario.escolaId }, select: { nome: true } }))?.nome ?? null;
  }
  return { sessao, turma, codigoNaSala, escola: escola || "ItaGame" };
}
