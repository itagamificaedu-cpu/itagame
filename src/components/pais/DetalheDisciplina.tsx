import Link from "next/link";
import { MEDIA_APROVACAO, montarDetalheDisciplina } from "@/lib/pais";

// Notas de uma disciplina no ano (18/12/2026): abre quando o pai (ou o professor) clica no
// nome da matéria no boletim. Mostra cada avaliação, a média de cada bimestre e a da turma.

type Detalhe = Awaited<ReturnType<typeof montarDetalheDisciplina>>;
const fmt = (n: number | null) => (n === null ? "—" : n.toFixed(1).replace(".", ","));
const cor = (n: number | null) => (n === null ? "#94a3b8" : n >= MEDIA_APROVACAO ? "#16a34a" : "#dc2626");
const fData = (d: string) => d.split("-").reverse().slice(0, 2).join("/");

export default function DetalheDisciplina({ detalhe, aluno, voltar }: { detalhe: Detalhe; aluno: string; voltar: string }) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm ring-2 ring-[#f5a623]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href={voltar} className="text-sm font-semibold text-[#1e3a5f] hover:underline">← Voltar ao boletim</Link>
          <h2 className="mt-1 text-2xl font-extrabold text-[#1e3a5f]">📘 {detalhe.disciplina}</h2>
          <p className="text-sm text-neutral-500">Todas as notas de <b className="uppercase">{aluno}</b> em {detalhe.ano}</p>
        </div>
        <div className="rounded-xl px-4 py-2 text-center" style={{ background: detalhe.final === null ? "#f1f5f9" : detalhe.aprovado ? "#dcfce7" : "#fef3c7" }}>
          <p className="text-3xl font-extrabold" style={{ color: cor(detalhe.final) }}>{fmt(detalhe.final)}</p>
          <p className="text-xs font-bold text-neutral-600">média do ano{detalhe.final !== null ? (detalhe.aprovado ? " · aprovado(a)" : " · recuperação") : ""}</p>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {detalhe.bimestres.map((b) => (
          <div key={b.bimestre} className="rounded-xl bg-[#f0f4f8] p-4">
            <div className="flex items-center justify-between">
              <p className="font-extrabold text-[#1e3a5f]">{b.bimestre}º bimestre</p>
              <p className="text-sm font-bold">média <span className="text-lg" style={{ color: cor(b.media) }}>{fmt(b.media)}</span></p>
            </div>
            {b.notas.length ? (
              <table className="mt-2 w-full text-sm">
                <thead><tr className="text-left text-[11px] uppercase text-neutral-500"><th className="py-1">Avaliação</th><th>Data</th><th className="text-center">Nota</th><th className="text-center">Turma</th></tr></thead>
                <tbody>
                  {b.notas.map((n, i) => (
                    <tr key={i} className="border-t border-white">
                      <td className="py-1.5 text-neutral-800">{n.avaliacao}</td>
                      <td className="text-neutral-500">{fData(n.data)}</td>
                      <td className="text-center text-base font-extrabold" style={{ color: cor(n.valor) }}>{fmt(n.valor)}</td>
                      <td className="text-center text-neutral-500">{fmt(n.turma)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="mt-2 text-sm text-neutral-500">Nenhuma nota lançada.</p>
            )}
          </div>
        ))}
      </div>
      <p className="mt-3 text-justify text-xs text-neutral-500">
        A coluna Turma é a média da turma naquela avaliação, para comparar. Média para aprovação: {fmt(MEDIA_APROVACAO)}.
      </p>
    </div>
  );
}
