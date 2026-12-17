"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { exigirAssinaturaAtiva } from "@/lib/acessoDados";
import { hojeFortaleza, paraData } from "@/lib/datasPresenca";
import { escreverObservacaoAulaComIa } from "@/lib/ia";
import { LIMITE_OBSERVACAO, cortarObservacao, lerItensDoPlano } from "@/lib/registroAula";

// Registro da aula (17/12/2026). O ItaGame só prepara o texto; quem lança é o
// professor, no Diário Online dele.

async function professorAtual() {
  const sessao = await exigirAssinaturaAtiva();
  if (sessao.colaborador) throw new Error("Este acesso não faz registro de aula.");
  return sessao;
}

async function planoDoProfessor(planoId: string) {
  const sessao = await professorAtual();
  const plano = await prisma.planoAula.findUnique({ where: { id: planoId } });
  if (!plano || plano.professorId !== sessao.userId) throw new Error("Plano não encontrado.");
  return { sessao, plano };
}

function diaValido(data: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(data) ? data : hojeFortaleza();
}

export type ResultadoPlano = { ok: true; id: string; itens: number } | { ok: false; erro: string };

export async function salvarPlanoAula(input: {
  id?: string;
  nome: string;
  disciplina: string;
  turmaIds: string[];
  textoItens: string;
}): Promise<ResultadoPlano> {
  const sessao = await professorAtual();
  const nome = input.nome.trim().slice(0, 120);
  const disciplina = input.disciplina.trim().slice(0, 120);
  if (nome.length < 3) return { ok: false, erro: "Dê um nome ao plano, por exemplo: Humanidade 8º ano." };
  if (disciplina.length < 3) return { ok: false, erro: "Escreva o nome da disciplina." };

  const turmas = await prisma.turma.findMany({
    where: { professorId: sessao.userId, id: { in: input.turmaIds } },
    select: { id: true },
  });
  if (!turmas.length) return { ok: false, erro: "Marque pelo menos uma turma." };

  const itens = lerItensDoPlano(input.textoItens);
  if (!input.id && !itens.length) {
    return { ok: false, erro: "Cole as aulas do plano: uma por linha, com conteúdo e subconteúdo." };
  }

  let planoId = input.id;
  if (planoId) {
    await planoDoProfessor(planoId);
    await prisma.planoAula.update({ where: { id: planoId }, data: { nome, disciplina, turmaIds: turmas.map((t) => t.id) } });
  } else {
    const novo = await prisma.planoAula.create({
      data: { professorId: sessao.userId, nome, disciplina, turmaIds: turmas.map((t) => t.id) },
    });
    planoId = novo.id;
  }

  if (itens.length) {
    await prisma.$transaction([
      prisma.planoAulaItem.deleteMany({ where: { planoId } }),
      prisma.planoAulaItem.createMany({ data: itens.map((it, i) => ({ planoId: planoId!, ordem: i + 1, ...it })) }),
    ]);
  }

  revalidatePath("/painel/registro-aula");
  const total = await prisma.planoAulaItem.count({ where: { planoId } });
  return { ok: true, id: planoId, itens: total };
}

export async function apagarPlanoAula(planoId: string) {
  await planoDoProfessor(planoId);
  await prisma.planoAula.delete({ where: { id: planoId } });
  revalidatePath("/painel/registro-aula");
}

export type ResultadoObservacao = { ok: true; observacao: string } | { ok: false; erro: string };

export async function gerarObservacaoAula(input: {
  planoId: string;
  itemId: string;
  data: string;
  oQueAconteceu?: string;
}): Promise<ResultadoObservacao> {
  const { plano } = await planoDoProfessor(input.planoId);
  const item = await prisma.planoAulaItem.findFirst({ where: { id: input.itemId, planoId: plano.id } });
  if (!item) return { ok: false, erro: "Escolha a aula do plano." };

  const dia = diaValido(input.data);
  const inicio = new Date(`${dia}T03:00:00.000Z`); // meia-noite em Fortaleza
  const fim = new Date(inicio.getTime() + 24 * 60 * 60 * 1000);
  const aplicacoes = await prisma.aplicacaoAtividade.findMany({
    where: { turmaId: { in: plano.turmaIds }, aplicadaEm: { gte: inicio, lt: fim } },
    select: { atividade: { select: { tema: true } } },
    take: 10,
  });
  const atividadesDoDia = [...new Set(aplicacoes.map((a) => a.atividade.tema))];

  try {
    const texto = await escreverObservacaoAulaComIa({
      disciplina: plano.disciplina,
      conteudo: item.conteudo,
      subconteudo: item.subconteudo,
      descricaoPlano: item.descricao,
      oQueAconteceu: input.oQueAconteceu?.slice(0, 500),
      atividadesDoDia,
      limite: LIMITE_OBSERVACAO - 20,
    });
    return { ok: true, observacao: cortarObservacao(texto) };
  } catch {
    return { ok: false, erro: "A IA não respondeu agora. Use o texto do plano ou tente de novo." };
  }
}

export async function marcarRegistroLancado(input: {
  planoId: string;
  itemId: string | null;
  data: string;
  conteudo: string;
  subconteudo: string;
  observacao: string;
}) {
  const { plano } = await planoDoProfessor(input.planoId);
  const item = input.itemId
    ? await prisma.planoAulaItem.findFirst({ where: { id: input.itemId, planoId: plano.id }, select: { id: true } })
    : null;
  const data = paraData(diaValido(input.data));
  const dados = {
    itemId: item?.id ?? null,
    conteudo: input.conteudo.trim().slice(0, 200),
    subconteudo: input.subconteudo.trim().slice(0, 300),
    observacao: cortarObservacao(input.observacao),
  };
  await prisma.registroAula.upsert({
    where: { planoId_data: { planoId: plano.id, data } },
    create: { planoId: plano.id, data, ...dados },
    update: dados,
  });
  revalidatePath("/painel/registro-aula");
}

export async function desfazerRegistroAula(registroId: string) {
  const sessao = await professorAtual();
  const registro = await prisma.registroAula.findUnique({ where: { id: registroId }, select: { plano: { select: { professorId: true } } } });
  if (!registro || registro.plano.professorId !== sessao.userId) throw new Error("Registro não encontrado.");
  await prisma.registroAula.delete({ where: { id: registroId } });
  revalidatePath("/painel/registro-aula");
}
