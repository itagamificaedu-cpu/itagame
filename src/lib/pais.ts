import "server-only";
import bcrypt from "bcryptjs";
import { randomInt } from "crypto";
import { prisma } from "@/lib/prisma";
import { diaDe, hojeFortaleza, paraData } from "@/lib/datasPresenca";

// ── Boletim e Portal dos Pais (18/12/2026) ─────────────────────────────────
// Notas: só as OFICIAIS por disciplina (NotaOficial), nada de XP.
// Acesso dos professores: dono da turma ou professor/coordenação da mesma escola
// (boletim tem várias disciplinas, cada uma de um professor).

export const URL_PORTAL = "https://itagame.itatecnologiaeducacional.tech/pais";

export const TIPOS_OCORRENCIA = {
  disciplinar: { rotulo: "Disciplinar", icone: "⚠️", cor: "#dc2626" },
  elogio: { rotulo: "Elogio", icone: "⭐", cor: "#16a34a" },
  atraso: { rotulo: "Atraso", icone: "⏰", cor: "#f59e0b" },
  saude: { rotulo: "Saúde", icone: "🩺", cor: "#0ea5e9" },
  tarefa: { rotulo: "Tarefa não feita", icone: "📚", cor: "#7c3aed" },
  aviso: { rotulo: "Aviso", icone: "📣", cor: "#1e3a5f" },
} as const;
export type TipoOcorrenciaChave = keyof typeof TIPOS_OCORRENCIA;

export function normalizarDisciplina(d: string) {
  return d.replace(/\s+/g, " ").trim().toUpperCase().slice(0, 60);
}

export function soDigitos(telefone: string) {
  let d = telefone.replace(/\D/g, "");
  if (d.startsWith("55") && d.length >= 12) d = d.slice(2);
  return d.length >= 10 && d.length <= 11 ? d : "";
}

export function primeiroNome(nome: string) {
  const p = nome.trim().split(/\s+/)[0] ?? "";
  return p.charAt(0).toUpperCase() + p.slice(1).toLowerCase();
}

// Código fácil de ditar: sem 0/O/1/I.
const LETRAS = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
export async function gerarCodigoResponsavel() {
  for (let t = 0; t < 20; t++) {
    const codigo = "PAI-" + Array.from({ length: 5 }, () => LETRAS[randomInt(LETRAS.length)]).join("");
    if (!(await prisma.responsavel.findUnique({ where: { codigo } }))) return codigo;
  }
  throw new Error("Não consegui gerar um código. Tente de novo.");
}
export async function gerarSenhaResponsavel() {
  const pin = String(randomInt(100000, 1000000));
  return { pin, hash: await bcrypt.hash(pin, 10) };
}

// ── Acesso do professor às turmas ──
type SessaoProf = { userId: string; colaborador: unknown };

export async function escolaDoUsuario(userId: string) {
  return (await prisma.usuario.findUnique({ where: { id: userId }, select: { escolaId: true } }))?.escolaId ?? null;
}

/** Turmas que o professor pode ver no boletim: as dele e as da mesma escola. */
export async function turmasDoBoletim(sessao: SessaoProf) {
  if (sessao.colaborador) return [];
  const escolaId = await escolaDoUsuario(sessao.userId);
  return prisma.turma.findMany({
    where: escolaId
      ? { OR: [{ professorId: sessao.userId }, { professor: { escolaId } }] }
      : { professorId: sessao.userId },
    orderBy: [{ nome: "asc" }],
    select: { id: true, nome: true, serie: true, professorId: true },
  });
}

export async function podeVerTurma(sessao: SessaoProf, turmaId: string) {
  if (sessao.colaborador) return false;
  const turma = await prisma.turma.findUnique({ where: { id: turmaId }, select: { professorId: true, professor: { select: { escolaId: true } } } });
  if (!turma) return false;
  if (turma.professorId === sessao.userId) return true;
  const minha = await escolaDoUsuario(sessao.userId);
  return !!minha && turma.professor.escolaId === minha;
}

export async function alunoAcessivel(sessao: SessaoProf, alunoId: string) {
  const aluno = await prisma.aluno.findUnique({ where: { id: alunoId }, select: { id: true, nome: true, turmaId: true, foto: true, turma: { select: { nome: true, serie: true } } } });
  if (!aluno || !(await podeVerTurma(sessao, aluno.turmaId))) return null;
  return aluno;
}

// ── Períodos do boletim ──
export type TipoPeriodo = "semana" | "mes" | "semestre" | "ano";

function somaDias(dia: string, n: number) {
  const d = paraData(dia);
  d.setUTCDate(d.getUTCDate() + n);
  return diaDe(d);
}

/** Semana de segunda a domingo; mês civil; semestre jan–jun ou jul–dez; ano letivo = ano civil. */
export function periodoDe(tipo: TipoPeriodo, referencia?: string) {
  const ref = referencia && /^\d{4}-\d{2}-\d{2}$/.test(referencia) ? referencia : hojeFortaleza();
  const [ano, mes] = ref.split("-").map(Number);
  if (tipo === "ano") {
    return { tipo, de: `${ano}-01-01`, ate: `${ano}-12-31`, rotulo: `Ano letivo de ${ano}`, anterior: `${ano - 1}-01-01`, proximo: `${ano + 1}-01-01` };
  }
  if (tipo === "semana") {
    const dow = (paraData(ref).getUTCDay() + 6) % 7; // 0 = segunda
    const de = somaDias(ref, -dow), ate = somaDias(de, 6);
    const f = (d: string) => paraData(d).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "UTC" });
    return { tipo, de, ate, rotulo: `Semana de ${f(de)} a ${f(ate)}`, anterior: somaDias(de, -7), proximo: somaDias(de, 7) };
  }
  if (tipo === "mes") {
    const de = `${ano}-${String(mes).padStart(2, "0")}-01`;
    const fim = new Date(Date.UTC(ano, mes, 0));
    const nome = paraData(de).toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });
    const ant = new Date(Date.UTC(ano, mes - 2, 1)), prox = new Date(Date.UTC(ano, mes, 1));
    return { tipo, de, ate: diaDe(fim), rotulo: nome.charAt(0).toUpperCase() + nome.slice(1), anterior: diaDe(ant), proximo: diaDe(prox) };
  }
  const primeiro = mes <= 6;
  const de = primeiro ? `${ano}-01-01` : `${ano}-07-01`;
  const ate = primeiro ? `${ano}-06-30` : `${ano}-12-31`;
  return {
    tipo, de, ate,
    rotulo: `${primeiro ? "1º" : "2º"} semestre de ${ano}`,
    anterior: primeiro ? `${ano - 1}-07-01` : `${ano}-01-01`,
    proximo: primeiro ? `${ano}-07-01` : `${ano + 1}-01-01`,
  };
}

export type Boletim = Awaited<ReturnType<typeof montarBoletim>>;

export async function montarBoletim(alunoId: string, de: string, ate: string) {
  const faixa = { gte: paraData(de), lte: paraData(ate) };
  const [notas, presencas, ocorrencias] = await Promise.all([
    prisma.notaOficial.findMany({ where: { alunoId, data: faixa }, orderBy: [{ disciplina: "asc" }, { data: "asc" }] }),
    prisma.presenca.findMany({ where: { alunoId, data: faixa }, select: { status: true, data: true } }),
    prisma.ocorrencia.findMany({ where: { alunoId, data: faixa }, orderBy: { data: "desc" } }),
  ]);
  const porDisciplina = new Map<string, { avaliacao: string; valor: number; data: string }[]>();
  for (const n of notas) porDisciplina.set(n.disciplina, [...(porDisciplina.get(n.disciplina) ?? []), { avaliacao: n.avaliacao, valor: n.valor, data: diaDe(n.data) }]);
  const disciplinas = [...porDisciplina].map(([disciplina, lista]) => ({
    disciplina,
    notas: lista,
    media: lista.reduce((s, x) => s + x.valor, 0) / lista.length,
  }));
  const presentes = presencas.filter((p) => p.status === "presente").length;
  const faltas = presencas.filter((p) => p.status === "falta").length;
  const justificadas = presencas.filter((p) => p.status === "justificada").length;
  const dias = presencas.length;
  return {
    de, ate,
    disciplinas,
    mediaGeral: disciplinas.length ? disciplinas.reduce((s, d) => s + d.media, 0) / disciplinas.length : null,
    frequencia: { dias, presentes, faltas, justificadas, percentual: dias ? Math.round(((presentes + justificadas) / dias) * 100) : null, diasFalta: presencas.filter((p) => p.status === "falta").map((p) => diaDe(p.data)).sort() },
    ocorrencias: ocorrencias.map((o) => ({ id: o.id, tipo: o.tipo as TipoOcorrenciaChave, descricao: o.descricao, data: diaDe(o.data), por: o.registradaPorNome })),
  };
}

// ── Avisos para os responsáveis ──
export function linkWhatsapp(numero: string | null, texto: string) {
  const d = numero ? soDigitos(numero) : "";
  return d ? `https://wa.me/55${d}?text=${encodeURIComponent(texto)}` : null;
}

/** Texto curto para o WhatsApp: nunca leva o detalhe da ocorrência, só o convite para entrar. */
export function textoWhatsapp(nomeAluno: string, titulo: string) {
  return `Olá! Escola: ${titulo} de ${primeiroNome(nomeAluno)}. Veja no Portal dos Pais: ${URL_PORTAL}`;
}

// Envio automático pela API oficial do WhatsApp (Meta). Fica DESLIGADO até existir
// número de produção, token permanente e modelo de mensagem aprovado:
// WHATSAPP_TOKEN, WHATSAPP_PHONE_ID e WHATSAPP_MODELO no .env do VPS.
export function whatsappAutomaticoLigado() {
  return !!(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_ID && process.env.WHATSAPP_MODELO);
}

async function enviarWhatsappAutomatico(numero: string, nomeAluno: string, titulo: string) {
  const resposta = await fetch(`https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_ID}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: `55${numero}`,
      type: "template",
      template: {
        name: process.env.WHATSAPP_MODELO,
        language: { code: "pt_BR" },
        components: [{ type: "body", parameters: [{ type: "text", text: primeiroNome(nomeAluno) }, { type: "text", text: titulo }] }],
      },
    }),
    signal: AbortSignal.timeout(8000),
  });
  return resposta.ok;
}

/** Cria o aviso no portal para cada responsável do aluno e tenta o WhatsApp automático (se ligado). */
export async function avisarResponsaveis(opcoes: { alunoId: string; tipo: "ocorrencia" | "novidade" | "boletim"; referenciaId?: string; titulo: string; texto: string }) {
  const vinculos = await prisma.responsavelAluno.findMany({
    where: { alunoId: opcoes.alunoId },
    select: { responsavel: { select: { id: true, whatsapp: true } }, aluno: { select: { nome: true } } },
  });
  let criados = 0;
  for (const v of vinculos) {
    const numero = v.responsavel.whatsapp ? soDigitos(v.responsavel.whatsapp) : "";
    const n = await prisma.notificacao.create({
      data: {
        responsavelId: v.responsavel.id, alunoId: opcoes.alunoId, tipo: opcoes.tipo, referenciaId: opcoes.referenciaId,
        titulo: opcoes.titulo.slice(0, 120), texto: opcoes.texto.slice(0, 2000), whatsapp: numero ? "pendente" : "sem_numero",
      },
    });
    criados++;
    if (numero && whatsappAutomaticoLigado()) {
      const ok = await enviarWhatsappAutomatico(numero, v.aluno.nome, opcoes.titulo).catch(() => false);
      await prisma.notificacao.update({ where: { id: n.id }, data: { whatsapp: ok ? "enviado" : "falhou", whatsappEm: ok ? new Date() : null } });
    }
  }
  return criados;
}

/** Avisos mais velhos que isso não aparecem na fila do WhatsApp. */
export function inicioFilaWhatsapp() {
  return new Date(Date.now() - 15 * 86400000);
}

/** Nome da escola no boletim: a escola do dono da turma; turma da conta ITA sem escola = CEITEC. */
export async function nomeEscolaDaTurma(turmaId: string) {
  const t = await prisma.turma.findUnique({ where: { id: turmaId }, select: { professor: { select: { escola: { select: { nome: true } } } } } });
  return t?.professor.escola?.nome ?? process.env.ESCOLA_PADRAO_NOME ?? "CEITEC Itapipoca";
}


// ── Boletim anual com resultado final (18/12/2026) ──
// Bimestre pela data da avaliação: jan–mar = 1º, abr–jun = 2º, jul–set = 3º, out–dez = 4º.
// Aprovação: média final de cada disciplina >= MEDIA_APROVACAO (6,0, confirmado) e frequência
// >= 75% (LDB, art. 24, VI). O CEITEC não reprova: quem não alcança fica EM RECUPERAÇÃO. É um documento informativo: o oficial é o da secretaria.
export const MEDIA_APROVACAO = Number(process.env.MEDIA_APROVACAO ?? 6);
export const FREQUENCIA_MINIMA = 75;

export type BoletimAnual = Awaited<ReturnType<typeof montarBoletimAnual>>;

// `ateDia` (opcional): só conta o que foi lançado até esse dia. Usado nas abas Semana, Mês e
// Semestre, que mostram as notas acumuladas até o fim do período (pedido do Genezio, 18/12).
// `deDia` (opcional): só a partir desse dia. Semana e Mês mostram só o que foi lançado naquela
// semana/mês; Semestre mostra acumulado desde janeiro.
export async function montarBoletimAnual(alunoId: string, ano: number, ateDia?: string, deDia?: string) {
  const de = deDia && deDia > `${ano}-01-01` ? deDia : `${ano}-01-01`, ate = ateDia && ateDia < `${ano}-12-31` ? ateDia : `${ano}-12-31`;
  const faixa = { gte: paraData(de), lte: paraData(ate) };
  const [notas, presencas, ocorrencias] = await Promise.all([
    prisma.notaOficial.findMany({ where: { alunoId, data: faixa }, orderBy: { data: "asc" } }),
    prisma.presenca.findMany({ where: { alunoId, data: faixa }, select: { status: true } }),
    prisma.ocorrencia.findMany({ where: { alunoId, data: faixa }, select: { tipo: true } }),
  ]);
  const bimestre = (d: Date) => Math.floor(d.getUTCMonth() / 3) + 1;
  const mapa = new Map<string, number[][]>();
  for (const n of notas) {
    const lista = mapa.get(n.disciplina) ?? [[], [], [], []];
    lista[bimestre(n.data) - 1].push(n.valor);
    mapa.set(n.disciplina, lista);
  }
  const media = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
  const disciplinas = [...mapa].sort(([a], [b]) => a.localeCompare(b, "pt-BR")).map(([disciplina, bims]) => {
    const b = bims.map(media);
    const feitas = b.filter((x): x is number => x !== null);
    const final = feitas.length ? feitas.reduce((s, x) => s + x, 0) / feitas.length : null;
    return { disciplina, bimestres: b, final, bimestresFechados: feitas.length, aprovado: final !== null && final >= MEDIA_APROVACAO };
  });
  const dias = presencas.length;
  const faltas = presencas.filter((p) => p.status === "falta").length;
  const justificadas = presencas.filter((p) => p.status === "justificada").length;
  const percentual = dias ? Math.round(((dias - faltas) / dias) * 1000) / 10 : null;
  const completo = disciplinas.length > 0 && disciplinas.every((d) => d.bimestresFechados === 4);
  const abaixo = disciplinas.filter((d) => !d.aprovado);
  let resultado: { texto: string; cor: string; explicacao: string };
  if (!disciplinas.length) resultado = { texto: "SEM NOTAS", cor: "#64748b", explicacao: "Nenhuma nota lançada neste ano." };
  else if (percentual !== null && percentual < FREQUENCIA_MINIMA) resultado = { texto: "EM RECUPERAÇÃO", cor: "#d97706", explicacao: `Frequência de ${percentual}%, abaixo dos ${FREQUENCIA_MINIMA}%: o aluno faz a recuperação das faltas.` };
  else if (!completo) resultado = { texto: "EM ANDAMENTO", cor: "#d97706", explicacao: "O ano ainda não fechou os quatro bimestres em todas as disciplinas." };
  else if (abaixo.length) resultado = { texto: "EM RECUPERAÇÃO", cor: "#d97706", explicacao: `Média abaixo de ${MEDIA_APROVACAO.toFixed(1).replace(".", ",")} em ${abaixo.map((d) => d.disciplina).join(", ")}.` };
  else resultado = { texto: "APROVADO(A)", cor: "#16a34a", explicacao: `Média final igual ou acima de ${MEDIA_APROVACAO.toFixed(1).replace(".", ",")} em todas as disciplinas e frequência de ${percentual ?? 100}%.` };
  const finais = disciplinas.map((d) => d.final).filter((x): x is number => x !== null);
  return {
    ano, disciplinas, resultado,
    mediaGeral: finais.length ? finais.reduce((a, b) => a + b, 0) / finais.length : null,
    frequencia: { dias, faltas, justificadas, percentual },
    ocorrencias: { elogios: ocorrencias.filter((o) => o.tipo === "elogio").length, outras: ocorrencias.filter((o) => o.tipo !== "elogio").length },
  };
}

/** Logo da escola no boletim (arquivo em public/escolas). */
export function logoDaEscola(nome: string) {
  return /ceitec/i.test(nome) ? "/escolas/ceitec.png" : null;
}

// ── Notas de uma disciplina no ano (18/12/2026): o pai clica na matéria e vê cada avaliação. ──
export async function montarDetalheDisciplina(alunoId: string, turmaId: string, disciplina: string, ano: number) {
  const faixa = { gte: paraData(`${ano}-01-01`), lte: paraData(`${ano}-12-31`) };
  const d = normalizarDisciplina(disciplina);
  const [minhas, turma] = await Promise.all([
    prisma.notaOficial.findMany({ where: { alunoId, disciplina: d, data: faixa }, orderBy: { data: "asc" } }),
    prisma.notaOficial.groupBy({ by: ["avaliacao", "data"], where: { turmaId, disciplina: d, data: faixa }, _avg: { valor: true } }),
  ]);
  const mediaTurma = new Map(turma.map((t) => [`${t.avaliacao}|${diaDe(t.data)}`, t._avg.valor]));
  const bimestres = [1, 2, 3, 4].map((b) => {
    const notas = minhas.filter((n) => Math.floor(n.data.getUTCMonth() / 3) + 1 === b).map((n) => ({
      avaliacao: n.avaliacao, data: diaDe(n.data), valor: n.valor, turma: mediaTurma.get(`${n.avaliacao}|${diaDe(n.data)}`) ?? null,
    }));
    return { bimestre: b, notas, media: notas.length ? notas.reduce((s, x) => s + x.valor, 0) / notas.length : null };
  });
  const fechados = bimestres.map((b) => b.media).filter((x): x is number => x !== null);
  const final = fechados.length ? fechados.reduce((a, b) => a + b, 0) / fechados.length : null;
  return { disciplina: d, ano, bimestres, final, aprovado: final !== null && final >= MEDIA_APROVACAO };
}
