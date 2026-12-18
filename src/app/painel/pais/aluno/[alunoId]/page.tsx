import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirAssinaturaAtiva } from "@/lib/acessoDados";
import { prisma } from "@/lib/prisma";
import { diaDe, hojeFortaleza } from "@/lib/datasPresenca";
import { nomeDaTurma } from "@/lib/registroAula";
import { alunoAcessivel, montarBoletim, montarBoletimAnual, montarDetalheDisciplina, nomeEscolaDaTurma, periodoDe, type TipoPeriodo } from "@/lib/pais";
import BoletimAluno, { SeletorPeriodo } from "@/components/pais/BoletimAluno";
import BoletimAnual from "@/components/pais/BoletimAnual";
import DetalheDisciplina from "@/components/pais/DetalheDisciplina";
import BotaoImprimir from "@/app/painel/turmas/[id]/pins/BotaoImprimir";
import { FormOcorrencia, GestaoResponsaveis, BotaoApagarOcorrencia } from "./AcoesAluno";

export default async function PaginaAlunoPais({ params, searchParams }: { params: Promise<{ alunoId: string }>; searchParams: Promise<{ periodo?: string; ref?: string; disc?: string }> }) {
  const sessao = await exigirAssinaturaAtiva();
  const { alunoId } = await params;
  const { periodo: p, ref, disc } = await searchParams;
  const aluno = await alunoAcessivel(sessao, alunoId);
  if (!aluno) notFound();
  const tipo: TipoPeriodo = p === "semana" || p === "semestre" || p === "mes" ? p : "ano";
  const periodo = periodoDe(tipo, ref);
  const voltar = `/painel/pais/aluno/${alunoId}?periodo=${tipo}${ref ? `&ref=${ref}` : ""}`;
  const linkDisc = `${voltar}&disc=`;
  const detalhe = disc ? await montarDetalheDisciplina(alunoId, aluno.turmaId, disc, Number(periodo.de.slice(0, 4))) : null;
  const doAno = await montarBoletimAnual(alunoId, Number(periodo.de.slice(0, 4)), periodo.ate, tipo === "semana" || tipo === "mes" ? periodo.de : undefined);
  const anual = tipo === "ano" ? doAno : null;
  const [boletim, vinculos, ultimas, escola] = await Promise.all([
    montarBoletim(alunoId, periodo.de, periodo.ate),
    prisma.responsavelAluno.findMany({
      where: { alunoId },
      orderBy: { criadoEm: "asc" },
      select: { parentesco: true, responsavel: { select: { id: true, nome: true, codigo: true, pinTexto: true, whatsapp: true, ultimoAcessoEm: true, _count: { select: { alunos: true } } } } },
    }),
    prisma.ocorrencia.findMany({ where: { alunoId }, orderBy: { data: "desc" }, take: 8, select: { id: true, tipo: true, data: true, descricao: true } }),
    nomeEscolaDaTurma(aluno.turmaId),
  ]);
  const turmaNome = nomeDaTurma(aluno.turma);

  return (
    <main className="px-4 pb-12 pt-6 sm:px-8 lg:pt-8 print:p-0">
      <style>{`@media print { @page { size: A4; margin: 12mm; } }`}</style>
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div>
            <Link href={`/painel/pais?turma=${aluno.turmaId}`} className="text-sm font-semibold text-[#1e3a5f] hover:underline">← {turmaNome}</Link>
            <h1 className="mt-1 text-2xl font-extrabold text-[#1e3a5f]">{aluno.nome}</h1>
          </div>
          <BotaoImprimir rotulo="🖨️ Imprimir boletim" />
        </div>

        <div className="mt-4 grid gap-5 lg:grid-cols-[1fr_360px] print:block">
          <div className="space-y-3">
            <SeletorPeriodo base={`/painel/pais/aluno/${alunoId}`} tipo={tipo} rotulo={periodo.rotulo} anterior={periodo.anterior} proximo={periodo.proximo} />
            {detalhe ? <DetalheDisciplina detalhe={detalhe} aluno={aluno.nome} voltar={voltar} /> : anual ? <BoletimAnual dados={anual} aluno={aluno.nome} turma={turmaNome} escola={escola} linkDisciplina={linkDisc} /> : <BoletimAluno boletim={boletim} aluno={aluno.nome} turma={turmaNome} escola={escola} rotulo={periodo.rotulo} linkDisciplina={linkDisc} notasDoAno={doAno?.disciplinas ?? []} />}
          </div>
          <div className="space-y-4 print:hidden">
            <FormOcorrencia alunoId={alunoId} hoje={hojeFortaleza()} temResponsavel={vinculos.length > 0} />
            <GestaoResponsaveis
              alunoId={alunoId}
              alunoNome={aluno.nome}
              responsaveis={vinculos.map((v) => ({ ...v.responsavel, parentesco: v.parentesco, filhos: v.responsavel._count.alunos, ultimoAcessoEm: v.responsavel.ultimoAcessoEm?.toISOString() ?? null }))}
            />
            {ultimas.length > 0 && (
              <div className="rounded-xl bg-white p-4 shadow-sm">
                <p className="font-bold text-[#1e3a5f]">Últimas ocorrências</p>
                <ul className="mt-2 space-y-1.5 text-sm">
                  {ultimas.map((o) => (
                    <li key={o.id} className="flex items-start gap-2">
                      <span className="flex-1 text-neutral-700"><b>{diaDe(o.data).split("-").reverse().slice(0, 2).join("/")}</b> {o.descricao.slice(0, 70)}{o.descricao.length > 70 ? "…" : ""}</span>
                      <BotaoApagarOcorrencia alunoId={alunoId} ocorrenciaId={o.id} />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
