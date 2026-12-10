import Link from "next/link";
import { turmaComCodigos } from "@/lib/dadosAluno";
import Carteirinha from "@/components/turmas/Carteirinha";
import BotaoImprimir from "../pins/BotaoImprimir";

// Todas as carteirinhas da turma: 9 por folha A4 (3 colunas × 3 linhas).
export default async function PaginaCarteirinhasTurma({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { turma, codigoNaSala, escola } = await turmaComCodigos(id);
  const ano = new Date().getFullYear();
  const folhas: (typeof turma.alunos)[] = [];
  for (let i = 0; i < turma.alunos.length; i += 9) folhas.push(turma.alunos.slice(i, i + 9));
  const semCodigo = turma.alunos.filter((a) => !codigoNaSala.has(a.id)).length;

  return (
    <main className="px-4 pb-12 pt-6 sm:px-8 lg:pt-8 print:p-0">
      <style>{`@media print { @page { size: A4; margin: 10mm; } .folha-carteirinhas { break-after: page; } .folha-carteirinhas:last-child { break-after: auto; } }`}</style>
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div>
            <Link href={`/painel/turmas/${turma.id}`} className="text-sm font-semibold text-[#1e3a5f] hover:underline">← {turma.nome}</Link>
            <h1 className="mt-2 text-2xl font-extrabold text-[#1e3a5f]">Carteirinhas da turma</h1>
            <p className="text-sm text-neutral-500">{turma.alunos.length} alunos · {folhas.length} {folhas.length === 1 ? "folha" : "folhas"} A4 · 9 por folha</p>
            {semCodigo > 0 && <p className="text-xs text-amber-700">{semCodigo} aluno(s) sem código na Sala saem sem QR.</p>}
          </div>
          <BotaoImprimir rotulo="🖨️ Imprimir todas" />
        </div>

        {folhas.map((folha, i) => (
          <div key={i} className="folha-carteirinhas mt-6 grid grid-cols-3 justify-items-center gap-[4mm] print:mt-0">
            {folha.map((a) => (
              <Carteirinha key={a.id} dados={{ nome: a.nome, foto: a.foto, codigo: codigoNaSala.get(a.id) ?? null, turma: turma.nome, serie: turma.serie, escola, ano }} />
            ))}
          </div>
        ))}
      </div>
    </main>
  );
}
