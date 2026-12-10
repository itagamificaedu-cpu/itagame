"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { exigirAssinaturaAtiva, getUsuarioAtual } from "@/lib/acessoDados";
import { alunoPeloCodigoDaSala } from "@/lib/integracaoSala";
import { hojeFortaleza, paraData } from "@/lib/datasPresenca";

// Presença (etapa 5 da unificação, 10/12/2026). Uma marcação por aluno por dia.

type Status = "presente" | "falta" | "justificada";

async function turmaDoProfessor(turmaId: string) {
  const sessao = await exigirAssinaturaAtiva();
  if (sessao.colaborador) throw new Error("Este acesso não faz chamada.");
  const turma = await prisma.turma.findUnique({ where: { id: turmaId }, select: { id: true, professorId: true } });
  if (!turma || turma.professorId !== sessao.userId) throw new Error("Turma não encontrada.");
  return { sessao, turma };
}

function dataValida(data: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(data) && data <= hojeFortaleza() ? data : hojeFortaleza();
}

/** Marca (ou desmarca, com status null) a presença de um aluno num dia. */
export async function marcarPresenca(turmaId: string, alunoId: string, data: string, status: Status | null) {
  await turmaDoProfessor(turmaId);
  const aluno = await prisma.aluno.findFirst({ where: { id: alunoId, turmaId }, select: { id: true } });
  if (!aluno) throw new Error("Aluno não encontrado nessa turma.");
  const dia = paraData(dataValida(data));

  if (status === null) {
    await prisma.presenca.deleteMany({ where: { alunoId, data: dia } });
  } else {
    await prisma.presenca.upsert({
      where: { alunoId_data: { alunoId, data: dia } },
      create: { alunoId, turmaId, data: dia, status, origem: "manual" },
      update: { status, origem: "manual", registradaEm: new Date() },
    });
  }
  revalidatePath("/painel/presenca");
}

/** Quem ainda não foi marcado no dia vira presente. */
export async function marcarTodosPresentes(turmaId: string, data: string) {
  await turmaDoProfessor(turmaId);
  const dia = paraData(dataValida(data));
  const alunos = await prisma.aluno.findMany({ where: { turmaId }, select: { id: true } });
  await prisma.presenca.createMany({
    data: alunos.map((a) => ({ alunoId: a.id, turmaId, data: dia, status: "presente" as const, origem: "manual" })),
    skipDuplicates: true,
  });
  revalidatePath("/painel/presenca");
}

export type ResultadoLeitura =
  | { ok: true; nome: string; turma: string; jaEstava: boolean }
  | { ok: false; erro: string };

/** Scanner: lê o código da carteirinha da Sala e marca presente hoje. */
export async function registrarPresencaPorCodigo(codigo: string): Promise<ResultadoLeitura> {
  const sessao = await exigirAssinaturaAtiva();
  if (sessao.colaborador) return { ok: false, erro: "Este acesso não faz chamada." };
  const usuario = await getUsuarioAtual();
  const limpo = String(codigo || "").trim().toUpperCase().slice(0, 40);
  if (!usuario || !limpo) return { ok: false, erro: "Código vazio." };

  const achado = await alunoPeloCodigoDaSala(usuario.email, limpo);
  if (!achado.ok) return achado;

  const aluno = await prisma.aluno.findUnique({
    where: { id: achado.alunoId },
    select: { id: true, nome: true, turma: { select: { id: true, nome: true, professorId: true } } },
  });
  if (!aluno || aluno.turma.professorId !== sessao.userId) {
    return { ok: false, erro: `${achado.nome} não é de uma turma sua.` };
  }

  const dia = paraData(hojeFortaleza());
  const antes = await prisma.presenca.findUnique({ where: { alunoId_data: { alunoId: aluno.id, data: dia } } });
  if (!antes || antes.status !== "presente") {
    await prisma.presenca.upsert({
      where: { alunoId_data: { alunoId: aluno.id, data: dia } },
      create: { alunoId: aluno.id, turmaId: aluno.turma.id, data: dia, status: "presente", origem: "qr" },
      update: { status: "presente", origem: "qr", registradaEm: new Date() },
    });
  }
  revalidatePath("/painel/presenca");
  return { ok: true, nome: aluno.nome, turma: aluno.turma.nome, jaEstava: antes?.status === "presente" };
}
