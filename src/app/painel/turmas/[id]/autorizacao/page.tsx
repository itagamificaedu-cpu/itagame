import Link from "next/link";
import { turmaComCodigos } from "@/lib/dadosAluno";
import BotaoImprimir from "../pins/BotaoImprimir";

// Autorização dos pais ou responsáveis (LGPD, etapa 7): uma por aluno, duas por folha A4.
export default async function PaginaAutorizacao({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { turma, escola } = await turmaComCodigos(id);
  const ano = new Date().getFullYear();

  return (
    <main className="px-4 pb-12 pt-6 sm:px-8 lg:pt-8 print:p-0">
      <style>{`@media print { @page { size: A4; margin: 12mm; } .autorizacao { break-inside: avoid; } .autorizacao:nth-child(2n) { break-after: page; } }`}</style>
      <div className="mx-auto max-w-3xl">
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div>
            <Link href={`/painel/turmas/${turma.id}`} className="text-sm font-semibold text-[#1e3a5f] hover:underline">← {turma.nome}</Link>
            <h1 className="mt-2 text-2xl font-extrabold text-[#1e3a5f]">Autorização dos responsáveis</h1>
            <p className="text-sm text-neutral-500">Uma para cada aluno, duas por folha A4. Mande para casa e guarde as assinadas na escola.</p>
          </div>
          <BotaoImprimir rotulo="🖨️ Imprimir autorizações" />
        </div>

        <div className="mt-6 print:mt-0">
          {turma.alunos.map((a) => (
            <div key={a.id} className="autorizacao mb-6 rounded-xl border-2 border-[#1e3a5f] bg-white p-6 text-[10.5pt] leading-snug print:mb-[8mm] print:rounded-none">
              <p className="text-center text-[12pt] font-extrabold uppercase text-[#1e3a5f]">{escola}</p>
              <p className="text-center text-[10pt] font-bold">Autorização de uso de dados e imagem do aluno · {ano}</p>
              <p className="mt-3 text-justify">
                Eu, ______________________________________________, responsável pelo(a) aluno(a){" "}
                <b className="uppercase">{a.nome}</b>, da turma <b>{turma.nome}</b> ({turma.serie}), autorizo a escola a
                cadastrar o(a) aluno(a) nas plataformas educacionais ItaGame e Sala Alunos Conectados, da ITA Tecnologia
                Educacional, com nome, turma, presença, pontos e resultados das atividades, só para fins pedagógicos e conforme
                a Lei Geral de Proteção de Dados (Lei nº 13.709/2018).
              </p>
              <p className="mt-2">Sobre a foto do(a) aluno(a) na carteirinha e no perfil da escola:</p>
              <p className="mt-1">( &nbsp; ) Autorizo a foto &nbsp;&nbsp;&nbsp; ( &nbsp; ) Não autorizo a foto</p>
              <p className="mt-2 text-justify text-[9pt] text-neutral-600">
                Posso pedir a qualquer momento para ver, corrigir ou apagar os dados do(a) aluno(a), pela escola. Os dados não
                são usados para propaganda nem passados para outras empresas. Termos completos em
                itagame.itatecnologiaeducacional.tech/termos
              </p>
              <div className="mt-6 grid grid-cols-2 gap-8 text-center text-[9pt]">
                <div><div className="border-t border-black pt-1">Assinatura do responsável</div></div>
                <div><div className="border-t border-black pt-1">Data: ____/____/______ &nbsp; Telefone: ______________</div></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
