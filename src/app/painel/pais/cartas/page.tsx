import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirAssinaturaAtiva } from "@/lib/acessoDados";
import { prisma } from "@/lib/prisma";
import { nomeDaTurma } from "@/lib/registroAula";
import { URL_PORTAL, escolaDoUsuario, podeVerTurma } from "@/lib/pais";
import BotaoImprimir from "@/app/painel/turmas/[id]/pins/BotaoImprimir";

// Carta de acesso dos pais (18/12/2026): código + senha, 4 por folha A4.
export default async function PaginaCartas({ searchParams }: { searchParams: Promise<{ turma?: string }> }) {
  const sessao = await exigirAssinaturaAtiva();
  const { turma: turmaId } = await searchParams;
  if (!turmaId || !(await podeVerTurma(sessao, turmaId))) notFound();
  const turma = await prisma.turma.findUnique({ where: { id: turmaId }, select: { id: true, nome: true, serie: true } });
  if (!turma) notFound();
  const escolaId = await escolaDoUsuario(sessao.userId);
  const escola = escolaId ? (await prisma.escola.findUnique({ where: { id: escolaId }, select: { nome: true } }))?.nome : null;
  const vinculos = await prisma.responsavelAluno.findMany({
    where: { aluno: { turmaId } },
    orderBy: [{ aluno: { nome: "asc" } }],
    select: { parentesco: true, aluno: { select: { nome: true } }, responsavel: { select: { nome: true, codigo: true, pinTexto: true } } },
  });

  return (
    <main className="px-4 pb-12 pt-6 sm:px-8 lg:pt-8 print:p-0">
      <style>{`@media print { @page { size: A4; margin: 10mm; } .carta { break-inside: avoid; } }`}</style>
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div>
            <Link href={`/painel/pais?turma=${turma.id}`} className="text-sm font-semibold text-[#1e3a5f] hover:underline">← Boletim e Pais</Link>
            <h1 className="mt-1 text-2xl font-extrabold text-[#1e3a5f]">Cartas de acesso dos pais · {nomeDaTurma(turma)}</h1>
            <p className="text-sm text-neutral-500">{vinculos.length} carta(s), 4 por folha. Recorte e entregue em mãos ou na reunião.</p>
          </div>
          <BotaoImprimir rotulo="🖨️ Imprimir cartas" />
        </div>
        {vinculos.length === 0 && <p className="mt-6 rounded-xl bg-white p-8 text-center text-neutral-500">Nenhum responsável cadastrado nesta turma ainda.</p>}
        <div className="mt-6 grid grid-cols-2 gap-4 print:mt-0 print:gap-[6mm]">
          {vinculos.map((v, i) => (
            <div key={i} className="carta rounded-xl border-2 border-dashed border-[#1e3a5f] bg-white p-4 text-[10pt] leading-snug">
              <p className="text-center text-[11pt] font-extrabold uppercase text-[#1e3a5f]">{escola ?? "Escola"}</p>
              <p className="text-center font-bold text-[#f5a623]">Portal dos Pais · acompanhe a vida escolar</p>
              <p className="mt-2">Responsável: <b>{v.responsavel.nome}</b> ({v.parentesco})</p>
              <p>Aluno(a): <b className="uppercase">{v.aluno.nome}</b></p>
              <div className="mt-2 rounded-lg bg-[#f0f4f8] p-2 text-center">
                <p className="text-[9pt] text-neutral-600">Entre em</p>
                <p className="font-bold text-[#1e3a5f]">{URL_PORTAL.replace("https://", "")}</p>
                <p className="mt-1 font-mono text-[12pt]">Código <b>{v.responsavel.codigo}</b></p>
                <p className="font-mono text-[12pt]">Senha <b>{v.responsavel.pinTexto}</b></p>
              </div>
              <p className="mt-2 text-justify text-[8.5pt] text-neutral-600">
                Lá você vê as notas por disciplina, a frequência, as ocorrências e os avisos da escola. Guarde esta senha e não
                passe para outras pessoas. Perdeu? Peça uma nova na escola.
              </p>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
