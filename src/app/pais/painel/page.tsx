import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { responsavelLogado } from "@/lib/paisSessao";
import { nomeDaTurma } from "@/lib/registroAula";
import { montarBoletim, montarBoletimAnual, montarDetalheDisciplina, nomeEscolaDaTurma, periodoDe, primeiroNome, type TipoPeriodo } from "@/lib/pais";
import BoletimAluno, { SeletorPeriodo } from "@/components/pais/BoletimAluno";
import BoletimAnual from "@/components/pais/BoletimAnual";
import DetalheDisciplina from "@/components/pais/DetalheDisciplina";
import { aceitarTermosPortal, sairPortal } from "@/app/actions/pais";
import { MarcarLidos } from "./MarcarLidos";

export const metadata = { title: "Portal dos Pais · ItaGame" };

// Painel do responsável (18/12/2026). Tudo passa pela lista de filhos DELE
// (ResponsavelAluno): o id do aluno na URL só vale se estiver nessa lista.
export default async function PainelPais({ searchParams }: { searchParams: Promise<{ filho?: string; periodo?: string; ref?: string; disc?: string }> }) {
  const resp = await responsavelLogado();
  if (!resp) redirect("/pais");

  if (!resp.termosAceitosEm) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f0f4f8] px-4 py-10">
        <div className="w-full max-w-lg rounded-2xl bg-white p-7 shadow">
          <h1 className="text-xl font-extrabold text-[#1e3a5f]">Antes de entrar</h1>
          <p className="mt-3 text-justify text-sm text-neutral-700">
            Olá, {primeiroNome(resp.nome)}! Este portal mostra as notas, a frequência, as ocorrências e os avisos da escola do
            seu filho. Os dados são da escola, tratados conforme a Lei Geral de Proteção de Dados (Lei nº 13.709/2018), e só
            você, com o seu código e a sua senha, vê o que é do seu filho. Não passe a senha para outras pessoas.
          </p>
          <p className="mt-2 text-justify text-sm text-neutral-700">
            Você pode pedir na escola, a qualquer momento, para corrigir dados ou deixar de receber os avisos. Termos completos
            em <a href="/termos" className="font-bold text-[#1e3a5f] underline">itagame.itatecnologiaeducacional.tech/termos</a>.
          </p>
          <form action={aceitarTermosPortal}>
            <button className="mt-5 w-full rounded-xl bg-[#1e3a5f] py-3 font-bold text-white">Li e concordo, quero entrar</button>
          </form>
          <form action={sairPortal}><button className="mt-2 w-full py-2 text-sm text-neutral-500">Sair</button></form>
        </div>
      </main>
    );
  }

  const { filho: filhoParam, periodo: p, ref, disc } = await searchParams;
  const filho = resp.filhos.find((f) => f.id === filhoParam) ?? resp.filhos[0] ?? null;
  const tipo: TipoPeriodo = p === "mes" || p === "semestre" || p === "semana" ? p : "ano";
  const periodo = periodoDe(tipo, ref);
  const [boletim, avisos, escola] = await Promise.all([
    filho ? montarBoletim(filho.id, periodo.de, periodo.ate) : null,
    prisma.notificacao.findMany({ where: { responsavelId: resp.id }, orderBy: { criadaEm: "desc" }, take: 30, select: { id: true, titulo: true, texto: true, criadaEm: true, lidaEm: true, alunoId: true } }),
    filho ? nomeEscolaDaTurma(filho.turmaId) : "",
  ]);
  const voltar = filho ? `/pais/painel?filho=${filho.id}&periodo=${tipo}${ref ? `&ref=${ref}` : ""}` : "/pais/painel";
  const linkDisc = `${voltar}&disc=`;
  const detalhe = filho && disc ? await montarDetalheDisciplina(filho.id, filho.turmaId, disc, Number(periodo.de.slice(0, 4))) : null;
  const doAno = filho ? await montarBoletimAnual(filho.id, Number(periodo.de.slice(0, 4)), periodo.ate, tipo === "semana" || tipo === "mes" ? periodo.de : undefined) : null;
  const anual = tipo === "ano" ? doAno : null;
  const naoLidos = avisos.filter((a) => !a.lidaEm).length;
  const nomeFilho = new Map(resp.filhos.map((f) => [f.id, primeiroNome(f.nome)]));

  return (
    <main className="min-h-screen bg-[#f0f4f8] pb-12">
      <header className="bg-[#1e3a5f] px-4 py-4 text-white print:hidden">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-wide text-[#f5a623]">Portal dos Pais</p>
            <p className="font-bold">Olá, {primeiroNome(resp.nome)}!</p>
          </div>
          <form action={sairPortal}><button className="rounded-lg bg-white/10 px-3 py-2 text-sm font-bold">Sair</button></form>
        </div>
      </header>

      <div className="mx-auto mt-5 max-w-5xl px-4">
        {resp.filhos.length > 1 && (
          <div className="mb-4 flex flex-wrap gap-2 print:hidden">
            {resp.filhos.map((f) => (
              <Link key={f.id} href={`/pais/painel?filho=${f.id}&periodo=${tipo}`} className={`rounded-full px-4 py-2 text-sm font-bold ${f.id === filho?.id ? "bg-[#f5a623] text-white" : "bg-white text-[#1e3a5f] ring-1 ring-neutral-200"}`}>{primeiroNome(f.nome)}</Link>
            ))}
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
          <div className="space-y-3">
            {filho && boletim ? (
              <>
                {/* Clicar no nome do filho abre as notas por disciplina do ano (pedido do Genezio, 18/12). */}
                <Link href={`/pais/painel?filho=${filho.id}&periodo=ano`} className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-transparent hover:ring-[#f5a623] print:hidden">
                  {filho.foto ? <img src={filho.foto} alt="" className="h-14 w-14 rounded-full object-cover" /> : <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#1e3a5f] text-2xl font-bold text-white">{filho.nome.charAt(0)}</span>}
                  <div className="flex-1">
                    <p className="font-extrabold text-[#1e3a5f]">{filho.nome}</p>
                    <p className="text-sm text-neutral-500">{nomeDaTurma(filho.turma)} · {filho.parentesco}</p>
                  </div>
                  <span className="rounded-full bg-[#f5a623] px-3 py-1.5 text-xs font-bold text-white">📘 Notas por disciplina ›</span>
                </Link>
                <SeletorPeriodo base="/pais/painel" tipo={tipo} rotulo={periodo.rotulo} anterior={periodo.anterior} proximo={periodo.proximo} extra={`&filho=${filho.id}`} />
                {detalhe ? <DetalheDisciplina detalhe={detalhe} aluno={filho.nome} voltar={voltar} /> : anual ? <BoletimAnual dados={anual} aluno={filho.nome} turma={nomeDaTurma(filho.turma)} escola={escola} linkDisciplina={linkDisc} /> : <BoletimAluno boletim={boletim} aluno={filho.nome} turma={nomeDaTurma(filho.turma)} escola={escola} rotulo={periodo.rotulo} linkDisciplina={linkDisc} notasDoAno={doAno?.disciplinas ?? []} />}
              </>
            ) : (
              <p className="rounded-2xl bg-white p-8 text-center text-neutral-500">Nenhum aluno ligado a este acesso. Fale com a escola.</p>
            )}
          </div>

          <aside className="print:hidden">
            <div className="rounded-2xl bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="font-extrabold text-[#1e3a5f]">🔔 Avisos da escola</p>
                {naoLidos > 0 && <span className="rounded-full bg-[#dc2626] px-2.5 py-0.5 text-xs font-bold text-white">{naoLidos} novo(s)</span>}
              </div>
              {avisos.length === 0 && <p className="mt-2 text-sm text-neutral-500">Nenhum aviso ainda.</p>}
              <ul className="mt-3 space-y-2">
                {avisos.map((a) => (
                  <li key={a.id} className={`rounded-xl p-3 text-sm ${a.lidaEm ? "bg-neutral-50" : "bg-[#fffbeb] ring-1 ring-[#f5a623]"}`}>
                    <p className="font-bold text-[#1e3a5f]">{a.titulo}{a.alunoId && resp.filhos.length > 1 ? ` · ${nomeFilho.get(a.alunoId) ?? ""}` : ""}</p>
                    <p className="mt-0.5 whitespace-pre-line text-justify text-neutral-700">{a.texto}</p>
                    <p className="mt-1 text-xs text-neutral-400">{a.criadaEm.toLocaleDateString("pt-BR", { timeZone: "America/Fortaleza" })}</p>
                  </li>
                ))}
              </ul>
              {naoLidos > 0 && <MarcarLidos />}
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
