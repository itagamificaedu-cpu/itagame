import Link from "next/link";
import { MEDIA_APROVACAO, montarDetalheDisciplina } from "@/lib/pais";

// Notas de uma disciplina no ano (18/12/2026): abre quando o pai (ou o professor) clica no
// nome da matéria no boletim. Pedido do Genezio: só as notas das avaliações que o aluno já fez,
// uma linha por bimestre, e em branco o bimestre que ainda não teve avaliação. Nada de resumo
// (médias ficam só no boletim). O CEITEC trabalha só com avaliação, sem trabalho.

type Detalhe = Awaited<ReturnType<typeof montarDetalheDisciplina>>;
const fmt = (n: number) => n.toFixed(1).replace(".", ",");
const cor = (n: number) => (n >= MEDIA_APROVACAO ? "#16a34a" : "#dc2626");
const fData = (d: string) => d.split("-").reverse().join("/");

export default function DetalheDisciplina({ detalhe, aluno, voltar }: { detalhe: Detalhe; aluno: string; voltar: string }) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm ring-2 ring-[#f5a623]">
      <Link href={voltar} className="text-sm font-semibold text-[#1e3a5f] hover:underline">← Voltar ao boletim</Link>
      <h2 className="mt-1 text-2xl font-extrabold text-[#1e3a5f]">📘 {detalhe.disciplina}</h2>
      <p className="text-sm text-neutral-500">Notas de <b className="uppercase">{aluno}</b> em {detalhe.ano}</p>

      <table className="mt-4 w-full border-collapse text-sm">
        <thead>
          <tr className="bg-[#1e3a5f] text-left text-xs uppercase text-white">
            <th className="px-3 py-2">Bimestre</th>
            <th className="px-3 py-2">Avaliação</th>
            <th className="px-3 py-2">Data</th>
            <th className="px-3 py-2 text-center">Nota</th>
          </tr>
        </thead>
        <tbody>
          {detalhe.bimestres.flatMap((b) =>
            b.notas.length
              ? b.notas.map((n, i) => (
                  <tr key={`${b.bimestre}-${i}`} className="border-b border-neutral-200">
                    <td className="px-3 py-2.5 font-bold text-[#1e3a5f]">{i === 0 ? `${b.bimestre}º Bim` : ""}</td>
                    <td className="px-3 py-2.5 text-neutral-800">{n.avaliacao}</td>
                    <td className="px-3 py-2.5 text-neutral-500">{fData(n.data)}</td>
                    <td className="px-3 py-2.5 text-center text-lg font-extrabold" style={{ color: cor(n.valor) }}>{fmt(n.valor)}</td>
                  </tr>
                ))
              : [
                  <tr key={b.bimestre} className="border-b border-neutral-200">
                    <td className="px-3 py-2.5 font-bold text-[#1e3a5f]">{b.bimestre}º Bim</td>
                    <td className="px-3 py-2.5" />
                    <td className="px-3 py-2.5" />
                    <td className="px-3 py-2.5" />
                  </tr>,
                ],
          )}
        </tbody>
      </table>
    </div>
  );
}
