"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { verificarSessao } from "@/lib/acessoDados";

// Aula aberta "Faça seu primeiro app com IA hoje": inscrição pública
// (página /aula-aberta) e a lista de inscritos, que só o dono vê.

const PERFIS = ["dono_negocio", "trabalha", "professor", "estudante", "outro"] as const;
export type PerfilAulaAberta = (typeof PERFIS)[number];

export type ResultadoInscricaoAulaAberta = { ok: true; jaInscrito: boolean } | { ok: false; erro: string };

export async function inscreverAulaAberta(input: {
  nome: string;
  whatsapp: string;
  perfil: string;
  negocio?: string;
  aceitaContato: boolean;
  nomeMeio?: string;
}): Promise<ResultadoInscricaoAulaAberta> {
  if (input.nomeMeio?.trim()) {
    return { ok: true, jaInscrito: false }; // robô caiu no campo escondido
  }

  const nome = input.nome.trim().slice(0, 120);
  let whatsapp = input.whatsapp.replace(/\D/g, "");
  if (whatsapp.startsWith("55") && whatsapp.length >= 12) whatsapp = whatsapp.slice(2);
  const negocio = input.negocio?.trim().slice(0, 120) || null;

  if (nome.length < 3) {
    return { ok: false, erro: "Escreva o seu nome." };
  }
  if (whatsapp.length < 10 || whatsapp.length > 11) {
    return { ok: false, erro: "Escreva o WhatsApp com DDD, por exemplo (88) 99999-9999." };
  }
  if (!PERFIS.includes(input.perfil as PerfilAulaAberta)) {
    return { ok: false, erro: "Escolha o que melhor descreve você." };
  }
  if (!input.aceitaContato) {
    return { ok: false, erro: "Marque que aceita receber a confirmação pelo WhatsApp." };
  }

  const existente = await prisma.inscricaoAulaAberta.findUnique({ where: { whatsapp } });
  await prisma.inscricaoAulaAberta.upsert({
    where: { whatsapp },
    create: { nome, whatsapp, perfil: input.perfil, negocio, aceitaContato: true },
    update: { nome, perfil: input.perfil, negocio, aceitaContato: true },
  });
  revalidatePath("/painel/admin/aula-aberta");
  return { ok: true, jaInscrito: !!existente };
}

export async function marcarContatadoAulaAberta(id: string, contatado: boolean) {
  const sessao = await verificarSessao();
  if (sessao.papel !== "ita_owner") {
    throw new Error("Sem permissão.");
  }
  await prisma.inscricaoAulaAberta.update({ where: { id }, data: { contatado } });
  revalidatePath("/painel/admin/aula-aberta");
}

export async function apagarInscricaoAulaAberta(id: string) {
  const sessao = await verificarSessao();
  if (sessao.papel !== "ita_owner") {
    throw new Error("Sem permissão.");
  }
  await prisma.inscricaoAulaAberta.delete({ where: { id } });
  revalidatePath("/painel/admin/aula-aberta");
}
