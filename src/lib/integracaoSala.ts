import "server-only";
import { SignJWT } from "jose";
import { prisma } from "@/lib/prisma";
import { escolaAtivaDoUsuario } from "@/lib/planoEscola";

// Cadastro único com a Sala Alunos Conectados (etapa 3 da unificação, 10/12/2026).
// O professor cadastra turma e aluno aqui no ItaGame; a Sala recebe sozinha.
// A Sala guarda o vínculo pelo id daqui, nunca cria o mesmo aluno duas vezes
// e nunca apaga nada. Se a Sala estiver fora do ar, o ItaGame segue normal.

const URL_SALA = "https://salaalunosconectados.itatecnologiaeducacional.tech";

export type AlunoNaSala = { id: number; nome: string; codigo: string; status: string; itagame_aluno_id: string | null };
export type SituacaoSala =
  | { ligada: false; erro?: string }
  | { ligada: true; turma: { id: number; nome: string; codigo: string; escola: string | null }; alunos: AlunoNaSala[]; criados?: number };

async function tokenSync(email: string) {
  const segredo = process.env.SSO_SALA_SEGREDO;
  if (!segredo) return null;
  // Escola com plano ativo vai junto: na primeira vez a Sala cria a conta dela (etapa 7).
  const usuario = await prisma.usuario.findUnique({ where: { email }, select: { id: true, nome: true } });
  const escola = usuario ? await escolaAtivaDoUsuario(usuario.id) : null;
  return new SignJWT(escola ? { email, nome: usuario?.nome, escola } : { email })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer("itagame")
    .setAudience("sala-sync")
    .setIssuedAt()
    .setExpirationTime("1m")
    .sign(new TextEncoder().encode(segredo));
}

async function chamarSala(email: string, caminho: string, corpo?: unknown): Promise<SituacaoSala> {
  const token = await tokenSync(email);
  if (!token) return { ligada: false, erro: "Integração com a Sala não configurada." };
  try {
    const resposta = await fetch(`${URL_SALA}/api/sync-itagame${caminho}`, {
      method: corpo ? "POST" : "GET",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: corpo ? JSON.stringify(corpo) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    const dados = await resposta.json().catch(() => ({}));
    if (!resposta.ok) return { ligada: false, erro: dados?.erro ?? `A Sala respondeu ${resposta.status}.` };
    return dados as SituacaoSala;
  } catch {
    return { ligada: false, erro: "Não consegui falar com a Sala agora." };
  }
}

async function dadosDaTurma(turmaId: string) {
  return prisma.turma.findUnique({
    where: { id: turmaId },
    include: {
      professor: { select: { email: true, papel: true } },
      alunos: { select: { id: true, nome: true, criadoEm: true }, orderBy: { nome: "asc" } },
    },
  });
}

/** Envia a turma e os alunos novos para a Sala. Nunca lança erro. */
export async function enviarTurmaParaSala(turmaId: string): Promise<SituacaoSala> {
  try {
    const turma = await dadosDaTurma(turmaId);
    if (!turma) return { ligada: false, erro: "Turma não encontrada." };
    return await chamarSala(turma.professor.email, "/turma", {
      turma: { id: turma.id, nome: turma.nome, serie: turma.serie },
      alunos: turma.alunos,
    });
  } catch (erro) {
    console.error("[integracaoSala] falha ao enviar turma", turmaId, erro);
    return { ligada: false, erro: "Falha ao enviar para a Sala." };
  }
}

/**
 * Depois de salvar no ItaGame: só manda para a Sala se a turma já estiver
 * ligada lá ou se for turma nova da conta. Colaborador restrito não envia.
 */
export async function sincronizarSeLigada(turmaId: string, opcoes: { turmaNova?: boolean; restrito?: boolean } = {}) {
  if (opcoes.restrito) return;
  if (opcoes.turmaNova) {
    await enviarTurmaParaSala(turmaId);
    return;
  }
  const turma = await dadosDaTurma(turmaId);
  if (!turma) return;
  const situacao = await chamarSala(turma.professor.email, `/turma/${encodeURIComponent(turma.id)}`);
  if (situacao.ligada) await enviarTurmaParaSala(turmaId);
}

/** Como a turma está na Sala (para mostrar na tela da turma). */
export async function situacaoNaSala(turmaId: string): Promise<SituacaoSala> {
  const turma = await dadosDaTurma(turmaId);
  if (!turma) return { ligada: false };
  return chamarSala(turma.professor.email, `/turma/${encodeURIComponent(turma.id)}`);
}

/** Presença: de qual aluno do ItaGame é este código de carteirinha da Sala. */
export async function alunoPeloCodigoDaSala(
  email: string,
  codigo: string
): Promise<{ ok: true; alunoId: string; nome: string } | { ok: false; erro: string }> {
  const token = await tokenSync(email);
  if (!token) return { ok: false, erro: "Integração com a Sala não configurada." };
  try {
    const resposta = await fetch(`${URL_SALA}/api/sync-itagame/codigo/${encodeURIComponent(codigo)}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    const dados = await resposta.json().catch(() => ({}));
    if (!resposta.ok) return { ok: false, erro: dados?.erro ?? "Código não encontrado." };
    return { ok: true, alunoId: dados.itagame_aluno_id, nome: dados.nome };
  } catch {
    return { ok: false, erro: "Não consegui falar com a Sala agora." };
  }
}
