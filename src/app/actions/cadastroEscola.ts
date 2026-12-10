"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { criarSessao } from "@/lib/sessao";
import { EsquemaCadastro } from "@/lib/definicoes";
import { verificarSessao } from "@/lib/acessoDados";

// Escola se cadastra sozinha (etapa 7 da unificação, 10/12/2026).
// Cria a escola, o coordenador (escola_admin) e a assinatura da escola ainda
// sem plano. O dono da plataforma ativa à mão em Administração → Escolas.

export type EstadoCadastroEscola =
  | { erros?: Record<string, string[] | undefined>; mensagem?: string }
  | undefined;

export async function cadastrarEscola(_e: EstadoCadastroEscola, formData: FormData): Promise<EstadoCadastroEscola> {
  const pessoa = EsquemaCadastro.safeParse({
    nome: formData.get("nome"),
    email: String(formData.get("email") ?? "").toLowerCase(),
    senha: formData.get("senha"),
  });
  const escola = String(formData.get("escola") ?? "").trim().replace(/\s+/g, " ").slice(0, 150);
  const cidade = String(formData.get("cidade") ?? "").trim().slice(0, 80);
  const telefone = String(formData.get("telefone") ?? "").replace(/[^\d()+\- ]/g, "").slice(0, 25);

  const erros: Record<string, string[] | undefined> = pessoa.success ? {} : pessoa.error.flatten().fieldErrors;
  if (escola.length < 3) erros.escola = ["Escreva o nome da escola."];
  if (cidade.length < 2) erros.cidade = ["Escreva a cidade."];
  if (telefone.replace(/\D/g, "").length < 10) erros.telefone = ["Escreva o WhatsApp com DDD."];
  if (Object.keys(erros).length || !pessoa.success) return { erros };
  if (formData.get("termos") !== "on") {
    return { mensagem: "Para cadastrar, leia e aceite os Termos de Uso e a Política de Privacidade." };
  }

  const { nome, email, senha } = pessoa.data;
  if (await prisma.usuario.findUnique({ where: { email } })) {
    return { mensagem: "Já existe uma conta com este e-mail. Entre com ela ou use outro e-mail." };
  }

  const agora = new Date();
  const senhaHash = await bcrypt.hash(senha, 10);
  const coordenador = await prisma.$transaction(async (tx) => {
    const nova = await tx.escola.create({ data: { nome: escola, cidade, telefone, termosAceitosEm: agora } });
    await tx.assinatura.create({ data: { escolaId: nova.id, plano: "gratis", status: "ativa" } });
    return tx.usuario.create({
      data: { nome, email, senhaHash, papel: "escola_admin", escolaId: nova.id, termosAceitosEm: agora },
    });
  });

  await criarSessao({ userId: coordenador.id, papel: coordenador.papel });
  redirect("/painel/escola/aguardando");
}

// ── Administração (só o dono da plataforma) ─────────────────────────────

async function exigirDono() {
  const sessao = await verificarSessao();
  if (sessao.papel !== "ita_owner" || sessao.colaborador) throw new Error("Acesso só do administrador.");
}

export async function ativarPlanoEscola(escolaId: string, meses: number) {
  await exigirDono();
  const m = Math.min(Math.max(Math.round(meses), 1), 36);
  const atual = await prisma.assinatura.findUnique({ where: { escolaId } });
  // Se ainda estiver valendo, soma os meses a partir do fim; senão, a partir de hoje.
  const base = atual?.validade && atual.validade > new Date() ? new Date(atual.validade) : new Date();
  base.setMonth(base.getMonth() + m);
  await prisma.assinatura.upsert({
    where: { escolaId },
    create: { escolaId, plano: "pro", status: "ativa", validade: base },
    update: { plano: "pro", status: "ativa", validade: base },
  });
  revalidatePath("/painel/admin/escolas");
}

export async function desativarPlanoEscola(escolaId: string) {
  await exigirDono();
  await prisma.assinatura.updateMany({ where: { escolaId }, data: { status: "cancelada" } });
  revalidatePath("/painel/admin/escolas");
}
