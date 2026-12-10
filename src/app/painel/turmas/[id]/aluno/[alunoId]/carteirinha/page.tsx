import Link from "next/link";
import { notFound } from "next/navigation";
import { turmaComCodigos } from "@/lib/dadosAluno";
import Carteirinha from "@/components/turmas/Carteirinha";
import BotaoImprimir from "../../../pins/BotaoImprimir";

// Carteirinha de um aluno: ver, salvar em PDF (pela impressão) ou ir para a turma toda.
export default async function PaginaCarteirinha({ params }: { params: Promise<{ id: string; alunoId: string }> }) {
  const { id, alunoId } = await params;
  const { turma, codigoNaSala, escola } = await turmaComCodigos(id);
  const aluno = turma.alunos.find((a) => a.id === alunoId);
  if (!aluno) notFound();
  const codigo = codigoNaSala.get(aluno.id) ?? null;

  return (
    <main className="px-4 pb-12 pt-6 sm:px-8 lg:pt-8 print:p-0">
      <style>{`@media print { @page { size: A4; margin: 15mm; } }`}</style>
      <div className="mx-auto max-w-2xl">
        <div className="print:hidden">
          <Link href={`/painel/turmas/${turma.id}/aluno/${aluno.id}`} className="text-sm font-semibold text-[#1e3a5f] hover:underline">← Voltar ao perfil</Link>
          <h1 className="mt-3 text-2xl font-extrabold text-[#1e3a5f]">Carteirinha: {aluno.nome}</h1>
        </div>

        <div className="mt-6 flex justify-center print:mt-0 print:justify-start">
          <Carteirinha dados={{ nome: aluno.nome, foto: aluno.foto, codigo, turma: turma.nome, serie: turma.serie, escola, ano: new Date().getFullYear() }} />
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-3 print:hidden">
          <BotaoImprimir rotulo="📥 Baixar PDF (crachá)" />
          <Link href={`/painel/turmas/${turma.id}/carteirinhas`}
            className="rounded-lg bg-[#f5a623] px-4 py-2 text-sm font-bold text-white hover:bg-[#e0951a]">
            🖨️ Imprimir turma ({turma.alunos.length} alunos)
          </Link>
          <Link href={`/painel/turmas/${turma.id}/aluno/${aluno.id}`}
            className="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-bold text-neutral-700">
            ✏️ Editar aluno
          </Link>
        </div>

        <div className="mt-6 rounded-2xl bg-white p-5 text-sm shadow-sm ring-1 ring-black/5 print:hidden">
          <p>Código: <b className="font-mono text-[#f5a623]">{codigo ?? "sem código na Sala"}</b> · Turma: <b className="text-[#1e3a5f]">{turma.nome}</b></p>
          <p className="mt-2 text-xs text-neutral-500">
            O QR é lido em Presença → Scanner e marca o aluno presente no dia. Para salvar em PDF, clique em Baixar PDF e escolha
            &quot;Salvar como PDF&quot; na janela da impressora. Imprimir turma coloca 9 carteirinhas por folha A4 (3 × 3), todas do mesmo tamanho.
          </p>
          {!codigo && <p className="mt-2 text-xs text-amber-700">Este aluno ainda não tem código na Sala, então a carteirinha sai sem QR. Abra a turma e clique em Atualizar na Sala.</p>}
        </div>
      </div>
    </main>
  );
}
