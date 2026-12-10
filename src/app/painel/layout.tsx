import { cookies } from "next/headers";
import { descriptografar } from "@/lib/sessao";
import { getUsuarioAtual } from "@/lib/acessoDados";
import { prisma } from "@/lib/prisma";
import { escolaAtivaDoUsuario } from "@/lib/planoEscola";
import ProtecaoColaborador from "@/components/ProtecaoColaborador";
import { ConchaPainel } from "@/components/painel/ConchaPainel";

// Só o login compartilhado dos professores (restrito) ganha a proteção contra
// print e cópia. Para a conta do dono e das escolas nada muda.
// Desde 10/12/2026 todas as telas do painel ganham o menu lateral do padrão ITA.
export default async function LayoutPainel({ children }: { children: React.ReactNode }) {
  const cookie = (await cookies()).get("itagame_sessao")?.value;
  const sessao = await descriptografar(cookie);

  const usuario = await getUsuarioAtual().catch(() => null);
  const assinatura = usuario
    ? await prisma.assinatura.findUnique({ where: { professorId: usuario.id } }).catch(() => null)
    : null;
  const proAtivo =
    (assinatura?.plano === "pro" &&
      assinatura.status === "ativa" &&
      !!assinatura.validade &&
      assinatura.validade > new Date()) ||
    (!!usuario && !!(await escolaAtivaDoUsuario(usuario.id).catch(() => null)));

  // Login compartilhado/colaborador não vê a parte de administração do dono.
  const papel = sessao?.restrito ? "professor" : usuario?.papel ?? "professor";

  return (
    <>
      {sessao?.restrito && <ProtecaoColaborador />}
      <ConchaPainel nome={usuario?.nome ?? "Professor"} papel={papel} proAtivo={!!proAtivo} semMenu={!!sessao?.restrito}>
        {children}
      </ConchaPainel>
    </>
  );
}
