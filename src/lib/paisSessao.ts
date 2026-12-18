import "server-only";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

// Sessão do RESPONSÁVEL no Portal dos Pais (18/12/2026). Separada da sessão do
// professor e da do aluno. Trocar a senha do responsável derruba as sessões antigas
// (o carimbo é um pedaço do hash da senha).

const chave = new TextEncoder().encode(process.env.SESSION_SECRET);
const NOME_COOKIE = "itagame_pais_sessao";
const DURACAO_DIAS = 60;
const LIMITE = 5;
const BLOQUEIO_MIN = 15;

type DadosPais = { responsavelId: string; carimbo: string };

export async function entrarResponsavel(codigo: string, senha: string): Promise<{ ok: true } | { ok: false; erro: string }> {
  const r = await prisma.responsavel.findUnique({ where: { codigo: codigo.trim().toUpperCase() } });
  if (!r) return { ok: false, erro: "Código ou senha não conferem." };
  if (r.bloqueadoAte && r.bloqueadoAte > new Date()) {
    const min = Math.max(1, Math.ceil((r.bloqueadoAte.getTime() - Date.now()) / 60000));
    return { ok: false, erro: `Muitas tentativas erradas. Tente de novo em ${min} minuto${min === 1 ? "" : "s"}.` };
  }
  if (!(await bcrypt.compare(senha.trim(), r.pinHash))) {
    const t = r.tentativasFalhas + 1;
    const bloqueia = t >= LIMITE;
    await prisma.responsavel.update({
      where: { id: r.id },
      data: bloqueia ? { tentativasFalhas: 0, bloqueadoAte: new Date(Date.now() + BLOQUEIO_MIN * 60000) } : { tentativasFalhas: t },
    });
    return { ok: false, erro: bloqueia ? `Muitas tentativas erradas. Tente de novo em ${BLOQUEIO_MIN} minutos.` : "Código ou senha não conferem." };
  }
  await prisma.responsavel.update({ where: { id: r.id }, data: { tentativasFalhas: 0, bloqueadoAte: null, ultimoAcessoEm: new Date() } });
  const token = await new SignJWT({ responsavelId: r.id, carimbo: r.pinHash.slice(-12) } satisfies DadosPais)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${DURACAO_DIAS}d`)
    .sign(chave);
  (await cookies()).set(NOME_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    expires: new Date(Date.now() + DURACAO_DIAS * 86400000),
    sameSite: "lax",
    path: "/",
  });
  return { ok: true };
}

/** O responsável logado, com os filhos dele. Null se não estiver logado. */
export async function responsavelLogado() {
  const cookie = (await cookies()).get(NOME_COOKIE)?.value;
  if (!cookie) return null;
  try {
    const { payload } = await jwtVerify(cookie, chave, { algorithms: ["HS256"] });
    const dados = payload as unknown as DadosPais;
    const r = await prisma.responsavel.findUnique({
      where: { id: dados.responsavelId },
      select: {
        id: true, nome: true, codigo: true, pinHash: true, termosAceitosEm: true,
        alunos: { select: { parentesco: true, aluno: { select: { id: true, nome: true, foto: true, turmaId: true, turma: { select: { nome: true, serie: true } } } } }, orderBy: { aluno: { nome: "asc" } } },
      },
    });
    if (!r || r.pinHash.slice(-12) !== dados.carimbo) return null;
    return { id: r.id, nome: r.nome, codigo: r.codigo, termosAceitosEm: r.termosAceitosEm, filhos: r.alunos.map((v) => ({ ...v.aluno, parentesco: v.parentesco })) };
  } catch {
    return null;
  }
}

export async function sairResponsavel() {
  (await cookies()).delete(NOME_COOKIE);
}
