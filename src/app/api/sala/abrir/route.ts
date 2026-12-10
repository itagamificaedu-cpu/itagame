import { randomUUID } from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SignJWT } from "jose";
import { descriptografar } from "@/lib/sessao";
import { getUsuarioAtual } from "@/lib/acessoDados";
import { escolaAtivaDoUsuario } from "@/lib/planoEscola";

// Login único com a Sala Alunos Conectados (etapa 2 da unificação, 10/12/2026).
// O professor logado clica em "Abrir a Sala"; aqui sai um passe curto (2 minutos,
// uso único) assinado com SSO_SALA_SEGREDO, e o navegador vai para a Sala, que
// troca o passe pelo login do painel dela. O passe vai depois do "#", então não
// fica gravado em log de servidor nenhum.

const URL_SALA = "https://salaalunosconectados.itatecnologiaeducacional.tech";

export async function GET(request: Request) {
  // Atrás do Nginx o request.url traz o endereço interno; o público é este.
  const base = process.env.URL_PUBLICA ?? "https://itagame.itatecnologiaeducacional.tech";
  void request;
  const cookie = (await cookies()).get("itagame_sessao")?.value;
  const sessao = await descriptografar(cookie);
  const usuario = await getUsuarioAtual();

  if (!sessao?.userId || !usuario) {
    return NextResponse.redirect(new URL("/login?next=/api/sala/abrir", base));
  }
  // Login compartilhado restrito não leva para a Sala.
  if (sessao.restrito) {
    return NextResponse.redirect(new URL("/painel", base));
  }

  const segredo = process.env.SSO_SALA_SEGREDO;
  if (!segredo) {
    // Sem a chave configurada, abre a Sala na tela de login normal.
    return NextResponse.redirect(`${URL_SALA}/login`);
  }

  // Escola com plano ativo vai junto: na primeira entrada a Sala cria a conta dela (etapa 7).
  const escola = await escolaAtivaDoUsuario(usuario.id);
  const passe = await new SignJWT({ email: usuario.email, nome: usuario.nome, ...(escola ? { escola } : {}) })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer("itagame")
    .setAudience("sala-alunos-conectados")
    .setJti(randomUUID())
    .setIssuedAt()
    .setExpirationTime("2m")
    .sign(new TextEncoder().encode(segredo));

  return NextResponse.redirect(`${URL_SALA}/entrar-itagame#passe=${passe}`);
}
