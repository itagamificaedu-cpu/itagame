import { prisma } from "@/lib/prisma";

// Plano por escola (etapa 7 da unificação, 10/12/2026). A escola não paga online:
// o dono da plataforma ativa à mão em Administração → Escolas, com uma data de validade.
// Enquanto valer, o coordenador e todos os professores da escola usam o ItaGame.

export function planoEscolaAtivo(assinatura: { plano: string; status: string; validade: Date | null } | null | undefined) {
  return !!assinatura && assinatura.plano === "pro" && assinatura.status === "ativa" && !!assinatura.validade && assinatura.validade > new Date();
}

/** Escola do usuário, se ela tiver plano ativo. */
export async function escolaAtivaDoUsuario(usuarioId: string) {
  const usuario = await prisma.usuario.findUnique({
    where: { id: usuarioId },
    select: { escola: { select: { id: true, nome: true, cidade: true, assinatura: true } } },
  });
  const escola = usuario?.escola;
  if (!escola || !planoEscolaAtivo(escola.assinatura)) return null;
  return { id: escola.id, nome: escola.nome, cidade: escola.cidade ?? undefined };
}
