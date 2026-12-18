"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { exigirAssinaturaAtiva } from "@/lib/acessoDados";
import { hojeFortaleza, paraData } from "@/lib/datasPresenca";
import {
  TIPOS_OCORRENCIA, alunoAcessivel, avisarResponsaveis, gerarCodigoResponsavel, gerarSenhaResponsavel,
  normalizarDisciplina, podeVerTurma, primeiroNome, soDigitos, type TipoOcorrenciaChave,
} from "@/lib/pais";
import { entrarResponsavel, responsavelLogado, sairResponsavel } from "@/lib/paisSessao";

// Boletim e Portal dos Pais (18/12/2026): ações do professor e do responsável.

type Resultado = { ok: true; mensagem?: string } | { ok: false; erro: string };

async function professor() {
  const sessao = await exigirAssinaturaAtiva();
  if (sessao.colaborador) throw new Error("Este acesso não mexe no boletim.");
  const usuario = await prisma.usuario.findUnique({ where: { id: sessao.userId }, select: { nome: true } });
  return { sessao, nome: usuario?.nome ?? "Escola" };
}

function dia(d: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : hojeFortaleza();
}

// ── Responsáveis ──
export async function cadastrarResponsavel(alunoId: string, dados: { nome: string; whatsapp: string; parentesco: string; codigoExistente?: string }): Promise<Resultado & { codigo?: string; senha?: string }> {
  try {
    const { sessao } = await professor();
    const aluno = await alunoAcessivel(sessao, alunoId);
    if (!aluno) return { ok: false, erro: "Aluno não encontrado." };
    const parentesco = dados.parentesco.trim().slice(0, 30) || "Responsável";

    // Irmãos: o mesmo responsável (mesmo código) passa a ver mais um filho.
    if (dados.codigoExistente?.trim()) {
      const r = await prisma.responsavel.findUnique({ where: { codigo: dados.codigoExistente.trim().toUpperCase() }, select: { id: true, alunos: { select: { aluno: { select: { turmaId: true } } } } } });
      if (!r) return { ok: false, erro: "Não achei esse código de responsável." };
      // Só junta se o professor também enxerga algum filho já ligado a esse responsável.
      const turmas = r.alunos.map((v) => v.aluno.turmaId);
      let pode = false;
      for (const t of turmas) if (await podeVerTurma(sessao, t)) { pode = true; break; }
      if (!pode) return { ok: false, erro: "Esse código é de outra escola." };
      await prisma.responsavelAluno.upsert({ where: { responsavelId_alunoId: { responsavelId: r.id, alunoId } }, create: { responsavelId: r.id, alunoId, parentesco }, update: { parentesco } });
      revalidatePath(`/painel/pais/aluno/${alunoId}`);
      return { ok: true, mensagem: "Responsável ligado a mais este filho. Ele usa o mesmo código e a mesma senha." };
    }

    const nome = dados.nome.replace(/\s+/g, " ").trim().slice(0, 80);
    if (nome.length < 3) return { ok: false, erro: "Escreva o nome do responsável." };
    const whatsapp = dados.whatsapp.trim() ? soDigitos(dados.whatsapp) : "";
    if (dados.whatsapp.trim() && !whatsapp) return { ok: false, erro: "WhatsApp inválido. Use DDD + número, ex.: 88 99999-9999." };
    const codigo = await gerarCodigoResponsavel();
    const { pin, hash } = await gerarSenhaResponsavel();
    await prisma.responsavel.create({
      data: { nome, whatsapp: whatsapp || null, codigo, pinHash: hash, pinTexto: pin, criadoPorId: sessao.userId, alunos: { create: { alunoId, parentesco } } },
    });
    revalidatePath(`/painel/pais/aluno/${alunoId}`);
    return { ok: true, codigo, senha: pin };
  } catch (e) {
    return { ok: false, erro: e instanceof Error ? e.message : "Erro ao cadastrar." };
  }
}

async function responsavelDoAluno(alunoId: string, responsavelId: string) {
  const { sessao } = await professor();
  if (!(await alunoAcessivel(sessao, alunoId))) throw new Error("Aluno não encontrado.");
  const v = await prisma.responsavelAluno.findUnique({ where: { responsavelId_alunoId: { responsavelId, alunoId } } });
  if (!v) throw new Error("Responsável não encontrado.");
  return sessao;
}

export async function novaSenhaResponsavel(alunoId: string, responsavelId: string): Promise<Resultado & { senha?: string }> {
  try {
    await responsavelDoAluno(alunoId, responsavelId);
    const { pin, hash } = await gerarSenhaResponsavel();
    await prisma.responsavel.update({ where: { id: responsavelId }, data: { pinHash: hash, pinTexto: pin, tentativasFalhas: 0, bloqueadoAte: null } });
    revalidatePath(`/painel/pais/aluno/${alunoId}`);
    return { ok: true, senha: pin };
  } catch (e) {
    return { ok: false, erro: e instanceof Error ? e.message : "Erro." };
  }
}

export async function editarWhatsappResponsavel(alunoId: string, responsavelId: string, numero: string): Promise<Resultado> {
  try {
    await responsavelDoAluno(alunoId, responsavelId);
    const d = numero.trim() ? soDigitos(numero) : "";
    if (numero.trim() && !d) return { ok: false, erro: "WhatsApp inválido." };
    await prisma.responsavel.update({ where: { id: responsavelId }, data: { whatsapp: d || null } });
    revalidatePath(`/painel/pais/aluno/${alunoId}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, erro: e instanceof Error ? e.message : "Erro." };
  }
}

/** Tira o responsável deste aluno. Se ele não tiver mais nenhum filho, a conta é apagada. */
export async function desligarResponsavel(alunoId: string, responsavelId: string): Promise<Resultado> {
  try {
    await responsavelDoAluno(alunoId, responsavelId);
    await prisma.responsavelAluno.delete({ where: { responsavelId_alunoId: { responsavelId, alunoId } } });
    const resta = await prisma.responsavelAluno.count({ where: { responsavelId } });
    if (!resta) await prisma.responsavel.delete({ where: { id: responsavelId } });
    revalidatePath(`/painel/pais/aluno/${alunoId}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, erro: e instanceof Error ? e.message : "Erro." };
  }
}

// ── Ocorrências ──
export async function registrarOcorrencia(alunoId: string, dados: { tipo: string; descricao: string; data: string; avisar: boolean }): Promise<Resultado> {
  try {
    const { sessao, nome } = await professor();
    const aluno = await alunoAcessivel(sessao, alunoId);
    if (!aluno) return { ok: false, erro: "Aluno não encontrado." };
    if (!(dados.tipo in TIPOS_OCORRENCIA)) return { ok: false, erro: "Escolha o tipo." };
    const descricao = dados.descricao.trim().slice(0, 1500);
    if (descricao.length < 5) return { ok: false, erro: "Escreva o que aconteceu." };
    const o = await prisma.ocorrencia.create({
      data: { alunoId, turmaId: aluno.turmaId, tipo: dados.tipo as TipoOcorrenciaChave, descricao, data: paraData(dia(dados.data)), registradaPorId: sessao.userId, registradaPorNome: nome },
    });
    let avisados = 0;
    if (dados.avisar) {
      const t = TIPOS_OCORRENCIA[dados.tipo as TipoOcorrenciaChave];
      avisados = await avisarResponsaveis({ alunoId, tipo: "ocorrencia", referenciaId: o.id, titulo: `${t.icone} ${t.rotulo}`, texto: descricao });
    }
    revalidatePath(`/painel/pais/aluno/${alunoId}`);
    return { ok: true, mensagem: dados.avisar ? (avisados ? `Ocorrência salva e ${avisados} responsável(is) avisado(s) no portal.` : "Ocorrência salva. Este aluno ainda não tem responsável cadastrado.") : "Ocorrência salva." };
  } catch (e) {
    return { ok: false, erro: e instanceof Error ? e.message : "Erro." };
  }
}

export async function apagarOcorrencia(alunoId: string, ocorrenciaId: string): Promise<Resultado> {
  try {
    const { sessao } = await professor();
    if (!(await alunoAcessivel(sessao, alunoId))) return { ok: false, erro: "Aluno não encontrado." };
    await prisma.ocorrencia.deleteMany({ where: { id: ocorrenciaId, alunoId } });
    await prisma.notificacao.deleteMany({ where: { referenciaId: ocorrenciaId, tipo: "ocorrencia" } });
    revalidatePath(`/painel/pais/aluno/${alunoId}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, erro: e instanceof Error ? e.message : "Erro." };
  }
}

// ── Novidade para a turma toda ──
export async function enviarNovidadeTurma(turmaId: string, dados: { titulo: string; texto: string }): Promise<Resultado> {
  try {
    const { sessao } = await professor();
    if (!(await podeVerTurma(sessao, turmaId))) return { ok: false, erro: "Turma não encontrada." };
    const titulo = dados.titulo.trim().slice(0, 100), texto = dados.texto.trim().slice(0, 2000);
    if (titulo.length < 3 || texto.length < 5) return { ok: false, erro: "Escreva o título e a mensagem." };
    const alunos = await prisma.aluno.findMany({ where: { turmaId }, select: { id: true } });
    let total = 0;
    for (const a of alunos) total += await avisarResponsaveis({ alunoId: a.id, tipo: "novidade", titulo: `📣 ${titulo}`, texto });
    revalidatePath(`/painel/pais`);
    return { ok: true, mensagem: total ? `Novidade enviada para ${total} responsável(is).` : "Ninguém da turma tem responsável cadastrado ainda." };
  } catch (e) {
    return { ok: false, erro: e instanceof Error ? e.message : "Erro." };
  }
}

export async function avisarBoletim(turmaId: string, rotuloPeriodo: string): Promise<Resultado> {
  try {
    const { sessao } = await professor();
    if (!(await podeVerTurma(sessao, turmaId))) return { ok: false, erro: "Turma não encontrada." };
    const alunos = await prisma.aluno.findMany({ where: { turmaId }, select: { id: true, nome: true } });
    let total = 0;
    for (const a of alunos) total += await avisarResponsaveis({ alunoId: a.id, tipo: "boletim", titulo: "📊 Boletim disponível", texto: `O boletim de ${primeiroNome(a.nome)} (${rotuloPeriodo}) já pode ser visto no portal.` });
    return { ok: true, mensagem: total ? `${total} responsável(is) avisado(s).` : "Ninguém da turma tem responsável cadastrado ainda." };
  } catch (e) {
    return { ok: false, erro: e instanceof Error ? e.message : "Erro." };
  }
}

export async function marcarWhatsappEnviado(notificacaoId: string): Promise<Resultado> {
  try {
    const { sessao } = await professor();
    const n = await prisma.notificacao.findUnique({ where: { id: notificacaoId }, select: { alunoId: true } });
    if (!n?.alunoId || !(await alunoAcessivel(sessao, n.alunoId))) return { ok: false, erro: "Aviso não encontrado." };
    await prisma.notificacao.update({ where: { id: notificacaoId }, data: { whatsapp: "enviado", whatsappEm: new Date() } });
    revalidatePath("/painel/pais/whatsapp");
    return { ok: true };
  } catch (e) {
    return { ok: false, erro: e instanceof Error ? e.message : "Erro." };
  }
}

// ── Notas oficiais ──
export type LinhaNota = { alunoId: string; valor: string };

export async function lancarNotas(turmaId: string, dados: { disciplina: string; avaliacao: string; data: string; tipo?: string; notas: LinhaNota[]; avisar: boolean }): Promise<Resultado> {
  try {
    const { sessao } = await professor();
    if (!(await podeVerTurma(sessao, turmaId))) return { ok: false, erro: "Turma não encontrada." };
    const disciplina = normalizarDisciplina(dados.disciplina);
    const avaliacao = dados.avaliacao.replace(/\s+/g, " ").trim().slice(0, 60);
    if (!disciplina || !avaliacao) return { ok: false, erro: "Escreva a disciplina e o nome da avaliação." };
    const data = paraData(dia(dados.data));
    const tipo = dados.tipo === "semanal" ? "semanal" : "mensal";
    const alunosTurma = new Set((await prisma.aluno.findMany({ where: { turmaId }, select: { id: true } })).map((a) => a.id));
    let salvas = 0, apagadas = 0;
    const erros: string[] = [];
    for (const l of dados.notas) {
      if (!alunosTurma.has(l.alunoId)) continue;
      const bruto = l.valor.trim().replace(",", ".");
      const chave = { alunoId_disciplina_avaliacao_data: { alunoId: l.alunoId, disciplina, avaliacao, data } };
      if (!bruto) {
        apagadas += (await prisma.notaOficial.deleteMany({ where: { alunoId: l.alunoId, disciplina, avaliacao, data } })).count;
        continue;
      }
      const valor = Number(bruto);
      if (!Number.isFinite(valor) || valor < 0 || valor > 10) { erros.push(l.valor); continue; }
      await prisma.notaOficial.upsert({ where: chave, create: { alunoId: l.alunoId, turmaId, disciplina, avaliacao, tipo, valor: Math.round(valor * 10) / 10, data, lancadaPorId: sessao.userId }, update: { tipo, valor: Math.round(valor * 10) / 10, lancadaPorId: sessao.userId } });
      salvas++;
    }
    if (erros.length) return { ok: false, erro: `Notas inválidas (use 0 a 10): ${erros.slice(0, 5).join(", ")}. As outras foram salvas.` };
    if (dados.avisar && salvas) {
      const comNota = dados.notas.filter((l) => l.valor.trim() && alunosTurma.has(l.alunoId)).map((l) => l.alunoId);
      for (const id of comNota) await avisarResponsaveis({ alunoId: id, tipo: "boletim", titulo: `📊 Nota nova de ${disciplina}`, texto: `${avaliacao}: nota lançada no boletim.` });
    }
    revalidatePath("/painel/pais/notas");
    return { ok: true, mensagem: `${salvas} nota(s) salva(s)${apagadas ? `, ${apagadas} apagada(s)` : ""}.` };
  } catch (e) {
    return { ok: false, erro: e instanceof Error ? e.message : "Erro." };
  }
}

// ── Portal dos Pais ──
export async function entrarPortal(_: unknown, form: FormData): Promise<{ erro?: string }> {
  const codigo = String(form.get("codigo") ?? ""), senha = String(form.get("senha") ?? "");
  if (!codigo.trim() || !/^\d{6}$/.test(senha.trim())) return { erro: "Digite o código (PAI-...) e a senha de 6 números." };
  const r = await entrarResponsavel(codigo, senha);
  if (!r.ok) return { erro: r.erro };
  redirect("/pais/painel");
}

export async function sairPortal() {
  await sairResponsavel();
  redirect("/pais");
}

export async function aceitarTermosPortal() {
  const r = await responsavelLogado();
  if (!r) redirect("/pais");
  await prisma.responsavel.update({ where: { id: r.id }, data: { termosAceitosEm: new Date() } });
  redirect("/pais/painel");
}

export async function marcarAvisosLidos() {
  const r = await responsavelLogado();
  if (!r) return;
  await prisma.notificacao.updateMany({ where: { responsavelId: r.id, lidaEm: null }, data: { lidaEm: new Date() } });
  revalidatePath("/pais/painel");
}

// ── Planilha da turma: digitar a nota direto na célula (18/12/2026) ──
// Cada célula Sem/Men de um bimestre é UMA nota ("Semanal 1º bim", "Mensal 1º bim").
// Data: hoje, se hoje cair nesse bimestre; senão o último dia do bimestre.
// Célula vazia apaga. Se já houver várias notas daquele tipo no bimestre, não mexe (edita no lançamento).
export async function salvarCelulaNota(turmaId: string, d: { alunoId: string; disciplina: string; ano: number; bimestre: number; tipo: string; valor: string }): Promise<Resultado> {
  try {
    const { sessao } = await professor();
    if (!(await podeVerTurma(sessao, turmaId))) return { ok: false, erro: "Turma não encontrada." };
    const aluno = await prisma.aluno.findFirst({ where: { id: d.alunoId, turmaId }, select: { id: true } });
    if (!aluno) return { ok: false, erro: "Aluno não encontrado." };
    const disciplina = normalizarDisciplina(d.disciplina);
    const tipo = d.tipo === "semanal" ? "semanal" : "mensal";
    const b = Math.min(4, Math.max(1, Math.floor(d.bimestre)));
    const ini = `${d.ano}-${String((b - 1) * 3 + 1).padStart(2, "0")}-01`;
    const fimData = new Date(Date.UTC(d.ano, b * 3, 0));
    const fim = fimData.toISOString().slice(0, 10);
    const existentes = await prisma.notaOficial.findMany({ where: { alunoId: d.alunoId, disciplina, tipo, data: { gte: paraData(ini), lte: paraData(fim) } } });
    if (existentes.length > 1) return { ok: false, erro: "Já tem várias notas aqui: corrija em Lançar nota." };
    const bruto = d.valor.trim().replace(",", ".");
    if (!bruto) {
      if (existentes[0]) await prisma.notaOficial.delete({ where: { id: existentes[0].id } });
      revalidatePath("/painel/pais/notas");
      return { ok: true, mensagem: "Apagada." };
    }
    const valor = Number(bruto);
    if (!Number.isFinite(valor) || valor < 0 || valor > 10) return { ok: false, erro: "Use uma nota de 0 a 10." };
    const v = Math.round(valor * 10) / 10;
    if (existentes[0]) {
      await prisma.notaOficial.update({ where: { id: existentes[0].id }, data: { valor: v, lancadaPorId: sessao.userId } });
    } else {
      const hoje = hojeFortaleza();
      const data = hoje >= ini && hoje <= fim ? hoje : fim;
      const avaliacao = `${tipo === "semanal" ? "Semanal" : "Mensal"} ${b}º bim`;
      await prisma.notaOficial.create({ data: { alunoId: d.alunoId, turmaId, disciplina, avaliacao, tipo, valor: v, data: paraData(data), lancadaPorId: sessao.userId } });
    }
    revalidatePath("/painel/pais/notas");
    return { ok: true, mensagem: "Salva." };
  } catch (e) {
    return { ok: false, erro: e instanceof Error ? e.message : "Erro." };
  }
}
