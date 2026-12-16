"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { exigirAssinaturaAtiva, getUsuarioAtual } from "@/lib/acessoDados";
import { hojeFortaleza, paraData } from "@/lib/datasPresenca";

// Chamada por rosto (16/12/2026). O reconhecimento roda no navegador (face-api); aqui só
// guardamos a "assinatura" do rosto (nunca a foto) e marcamos a presença de hoje.
// Cadastrar exige a autorização dos responsáveis (LGPD: dado biométrico de menor).

async function turmaDoProfessor(turmaId: string) {
  const sessao = await exigirAssinaturaAtiva();
  if (sessao.colaborador) throw new Error("Este acesso não faz chamada.");
  const turma = await prisma.turma.findUnique({ where: { id: turmaId }, select: { id: true, nome: true, professorId: true } });
  if (!turma || turma.professorId !== sessao.userId) throw new Error("Turma não encontrada.");
  return turma;
}

function descritoresValidos(lista: unknown): lista is number[][] {
  return (
    Array.isArray(lista) &&
    lista.length >= 1 &&
    lista.length <= 5 &&
    lista.every((d) => Array.isArray(d) && d.length === 128 && d.every((n) => typeof n === "number" && Number.isFinite(n)))
  );
}

export type AlunoComRosto = { id: string; nome: string; descritores: number[][] };

/** As assinaturas dos rostos da turma, para comparar no navegador. */
export async function descritoresDaTurma(turmaId: string): Promise<AlunoComRosto[]> {
  await turmaDoProfessor(turmaId);
  const lista = await prisma.rostoAluno.findMany({
    where: { aluno: { turmaId } },
    select: { descritores: true, aluno: { select: { id: true, nome: true } } },
  });
  return lista.map((r) => ({ id: r.aluno.id, nome: r.aluno.nome, descritores: r.descritores as number[][] }));
}

/** Cadastra (ou troca) o rosto de um aluno. */
export async function cadastrarRosto(turmaId: string, alunoId: string, descritores: number[][], autorizacao: boolean) {
  await turmaDoProfessor(turmaId);
  if (autorizacao !== true) return { ok: false as const, erro: "Marque que os responsáveis autorizaram por escrito." };
  if (!descritoresValidos(descritores)) return { ok: false as const, erro: "Rosto inválido. Tire as fotos de novo." };
  const aluno = await prisma.aluno.findFirst({ where: { id: alunoId, turmaId }, select: { id: true } });
  if (!aluno) return { ok: false as const, erro: "Aluno não encontrado nessa turma." };
  const usuario = await getUsuarioAtual();
  const arredondados = descritores.map((d) => d.map((n) => Math.round(n * 1e5) / 1e5));
  await prisma.rostoAluno.upsert({
    where: { alunoId },
    create: { alunoId, descritores: arredondados, autorizacaoEm: new Date(), cadastradoPor: usuario?.email ?? null },
    update: { descritores: arredondados, autorizacaoEm: new Date(), cadastradoPor: usuario?.email ?? null, criadoEm: new Date() },
  });
  revalidatePath("/painel/presenca/rosto");
  return { ok: true as const };
}

/** Apaga o rosto do aluno (saiu da escola ou os pais pediram). */
export async function apagarRosto(turmaId: string, alunoId: string) {
  await turmaDoProfessor(turmaId);
  await prisma.rostoAluno.deleteMany({ where: { alunoId, aluno: { turmaId } } });
  revalidatePath("/painel/presenca/rosto");
}

export type ResultadoRosto = { ok: true; nome: string; jaEstava: boolean } | { ok: false; erro: string };

/** O rosto foi reconhecido: marca presente hoje (só a primeira vez conta). */
export async function registrarPresencaPorRosto(turmaId: string, alunoId: string): Promise<ResultadoRosto> {
  try {
    await turmaDoProfessor(turmaId);
  } catch (e) {
    return { ok: false, erro: (e as Error).message };
  }
  const aluno = await prisma.aluno.findFirst({ where: { id: alunoId, turmaId }, select: { id: true, nome: true } });
  if (!aluno) return { ok: false, erro: "Esse aluno não é desta turma." };
  const dia = paraData(hojeFortaleza());
  const antes = await prisma.presenca.findUnique({ where: { alunoId_data: { alunoId, data: dia } } });
  if (!antes || antes.status !== "presente") {
    await prisma.presenca.upsert({
      where: { alunoId_data: { alunoId, data: dia } },
      create: { alunoId, turmaId, data: dia, status: "presente", origem: "rosto" },
      update: { status: "presente", origem: "rosto", registradaEm: new Date() },
    });
  }
  revalidatePath("/painel/presenca");
  return { ok: true, nome: aluno.nome, jaEstava: antes?.status === "presente" };
}

/** Lista do dia (para atualizar a tela da câmera). */
export async function presencasDeHoje(turmaId: string) {
  await turmaDoProfessor(turmaId);
  const marcacoes = await prisma.presenca.findMany({
    where: { turmaId, data: paraData(hojeFortaleza()) },
    select: { alunoId: true, status: true, origem: true, registradaEm: true },
  });
  return marcacoes.map((m) => ({ ...m, registradaEm: m.registradaEm.toISOString() }));
}
