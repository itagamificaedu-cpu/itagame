"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { exigirAssinaturaAtiva } from "@/lib/acessoDados";
import { filtroTurmas } from "@/lib/turmasColaborador";

// Sala Maker no ItaGame (10/12/2026). Tudo pertence ao professor logado.

const CAMINHO = "/painel/sala-maker";
const txt = (f: FormData, k: string, max = 300) => String(f.get(k) ?? "").trim().slice(0, max);
const dataDe = (s: string) => (/^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(`${s}T00:00:00Z`) : null);

async function dono() {
  const sessao = await exigirAssinaturaAtiva();
  return sessao;
}

export async function salvarConfigSalaMaker(f: FormData) {
  const { userId } = await dono();
  const nome = txt(f, "nome", 80) || "Sala Maker";
  const descricao = txt(f, "descricao", 120);
  await prisma.salaMakerConfig.upsert({ where: { professorId: userId }, create: { professorId: userId, nome, descricao }, update: { nome, descricao } });
  revalidatePath(CAMINHO);
}

export async function criarAgendamento(f: FormData) {
  const { userId } = await dono();
  const data = dataDe(txt(f, "data", 10));
  const inicio = txt(f, "inicio", 5), fim = txt(f, "fim", 5);
  if (!data || !/^\d{2}:\d{2}$/.test(inicio) || !/^\d{2}:\d{2}$/.test(fim) || fim <= inicio) return;
  await prisma.salaMakerAgendamento.create({
    data: { professorId: userId, data, inicio, fim, turma: txt(f, "turma", 80), responsavel: txt(f, "responsavel", 80), finalidade: txt(f, "finalidade", 300), status: "aprovado" },
  });
  revalidatePath(CAMINHO);
}

export async function mudarStatusAgendamento(id: string, status: string) {
  const { userId } = await dono();
  if (!["pendente", "aprovado", "recusado", "cancelado", "concluido"].includes(status)) return;
  await prisma.salaMakerAgendamento.updateMany({ where: { id, professorId: userId }, data: { status } });
  revalidatePath(CAMINHO);
}

export async function apagarAgendamento(id: string) {
  const { userId } = await dono();
  await prisma.salaMakerAgendamento.deleteMany({ where: { id, professorId: userId } });
  revalidatePath(CAMINHO);
}

export async function criarAtividadeMaker(f: FormData) {
  const { userId } = await dono();
  const titulo = txt(f, "titulo", 150);
  if (!titulo) return;
  await prisma.salaMakerAtividade.create({
    data: { professorId: userId, titulo, descricao: txt(f, "descricao", 2000), turma: txt(f, "turma", 80), status: txt(f, "status", 20) || "andamento", inicio: dataDe(txt(f, "inicio", 10)), fim: dataDe(txt(f, "fim", 10)) },
  });
  revalidatePath(CAMINHO);
}

export async function mudarStatusAtividadeMaker(id: string, status: string) {
  const { userId } = await dono();
  if (!["planejada", "andamento", "concluida"].includes(status)) return;
  await prisma.salaMakerAtividade.updateMany({ where: { id, professorId: userId }, data: { status } });
  revalidatePath(CAMINHO);
}

export async function apagarAtividadeMaker(id: string) {
  const { userId } = await dono();
  await prisma.salaMakerAtividade.deleteMany({ where: { id, professorId: userId } });
  revalidatePath(CAMINHO);
}

export async function criarEquipamento(f: FormData) {
  const { userId } = await dono();
  const nome = txt(f, "nome", 120);
  if (!nome) return;
  const quantidade = Math.max(1, Math.min(999, Number.parseInt(txt(f, "quantidade", 4)) || 1));
  await prisma.salaMakerEquipamento.create({
    data: { professorId: userId, nome, categoria: txt(f, "categoria", 60), quantidade, observacao: txt(f, "observacao", 300) },
  });
  revalidatePath(CAMINHO);
}

export async function mudarStatusEquipamento(id: string, status: string) {
  const { userId } = await dono();
  if (!["disponivel", "em_uso", "manutencao", "quebrado"].includes(status)) return;
  await prisma.salaMakerEquipamento.updateMany({ where: { id, professorId: userId }, data: { status } });
  revalidatePath(CAMINHO);
}

export async function apagarEquipamento(id: string) {
  const { userId } = await dono();
  await prisma.salaMakerEquipamento.deleteMany({ where: { id, professorId: userId } });
  revalidatePath(CAMINHO);
}

/** Marca ou desmarca alunos de uma turma do professor como inscritos na Sala Maker. */
export async function salvarInscricoes(f: FormData) {
  const sessao = await dono();
  const turmaId = txt(f, "turmaId", 40);
  const turma = await prisma.turma.findFirst({ where: { id: turmaId, professorId: sessao.userId, ...filtroTurmas(sessao) }, select: { alunos: { select: { id: true } } } });
  if (!turma) return;
  const daTurma = turma.alunos.map((a) => a.id);
  const marcados = f.getAll("aluno").map(String).filter((id) => daTurma.includes(id));
  await prisma.$transaction([
    prisma.salaMakerInscricao.deleteMany({ where: { professorId: sessao.userId, alunoId: { in: daTurma.filter((id) => !marcados.includes(id)) } } }),
    prisma.salaMakerInscricao.createMany({ data: marcados.map((alunoId) => ({ professorId: sessao.userId, alunoId })), skipDuplicates: true }),
  ]);
  revalidatePath(CAMINHO);
}
