import Link from "next/link";
import { FREQUENCIA_MINIMA, MEDIA_APROVACAO, logoDaEscola, type BoletimAnual as Dados } from "@/lib/pais";

// Boletim escolar anual (18/12/2026): as quatro notas bimestrais de cada disciplina, a média
// final, a frequência e o resultado do ano. Cabe numa folha A4 para imprimir.

const fmt = (n: number | null) => (n === null ? "—" : n.toFixed(1).replace(".", ","));
const corNota = (n: number | null) => (n === null ? "#94a3b8" : n >= MEDIA_APROVACAO ? "#1e3a5f" : "#dc2626");

export default function BoletimAnual({ dados, aluno, turma, escola, cidade = "Itapipoca, Ceará", linkDisciplina }: { dados: Dados; aluno: string; turma: string; escola: string; cidade?: string; linkDisciplina?: string }) {
  const logo = logoDaEscola(escola);
  const f = dados.frequencia;
  return (
    <div className="boletim-anual rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5 print:rounded-none print:p-0 print:shadow-none print:ring-0">
      <div className="flex items-center gap-4 border-b-4 border-[#1e3a5f] pb-4">
        {logo ? <img src={logo} alt={`Logo ${escola}`} className="h-24 w-24 object-contain" /> : null}
        <div className="flex-1">
          <p className="text-lg font-extrabold uppercase leading-tight text-[#1e3a5f]">{escola}</p>
          <p className="text-xs text-neutral-500">{cidade}</p>
          <p className="mt-1 text-2xl font-extrabold text-[#1e3a5f]">Boletim Escolar · Ano Letivo {dados.ano}</p>
        </div>
        <div className="rounded-xl px-4 py-3 text-center text-white" style={{ background: dados.resultado.cor }}>
          <p className="text-[10px] font-bold uppercase tracking-wider opacity-90">Resultado final</p>
          <p className="text-lg font-extrabold leading-tight">{dados.resultado.texto}</p>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-4">
        <p><span className="text-neutral-500">Aluno(a):</span> <b className="uppercase text-[#1e3a5f]">{aluno}</b></p>
        <p><span className="text-neutral-500">Turma:</span> <b>{turma}</b></p>
        <p><span className="text-neutral-500">Média geral:</span> <b style={{ color: corNota(dados.mediaGeral) }}>{fmt(dados.mediaGeral)}</b></p>
        <p><span className="text-neutral-500">Frequência:</span> <b>{f.percentual === null ? "—" : `${String(f.percentual).replace(".", ",")}%`}</b></p>
      </div>

      <table className="mt-4 w-full border-collapse text-sm">
        <thead>
          <tr className="bg-[#1e3a5f] text-white">
            <th className="px-3 py-2 text-left">Disciplina</th>
            {["1º Bim", "2º Bim", "3º Bim", "4º Bim"].map((b) => <th key={b} className="px-2 py-2 text-center">{b}</th>)}
            <th className="px-2 py-2 text-center">Média final</th>
            <th className="px-3 py-2 text-center">Situação</th>
          </tr>
        </thead>
        <tbody>
          {dados.disciplinas.map((d, i) => (
            <tr key={d.disciplina} className={i % 2 ? "bg-[#f0f4f8]" : "bg-white"}>
              <td className="px-3 py-2 font-bold text-[#1e3a5f]">{linkDisciplina ? <Link href={linkDisciplina + encodeURIComponent(d.disciplina)} className="underline decoration-[#f5a623] decoration-2 underline-offset-4 hover:text-[#f5a623] print:no-underline">{d.disciplina} ›</Link> : d.disciplina}</td>
              {d.bimestres.map((b, j) => <td key={j} className="px-2 py-2 text-center font-semibold" style={{ color: corNota(b) }}>{fmt(b)}</td>)}
              <td className="px-2 py-2 text-center text-base font-extrabold" style={{ color: corNota(d.final) }}>{fmt(d.final)}</td>
              <td className="px-3 py-2 text-center text-xs font-bold" style={{ color: d.aprovado ? "#16a34a" : "#dc2626" }}>{d.aprovado ? "Aprovado(a)" : d.bimestresFechados < 4 ? "Em andamento" : "Recuperação"}</td>
            </tr>
          ))}
          {!dados.disciplinas.length && <tr><td colSpan={7} className="px-3 py-6 text-center text-neutral-500">Nenhuma nota lançada neste ano.</td></tr>}
        </tbody>
      </table>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-[#f0f4f8] p-3 text-sm">
          <p className="font-extrabold text-[#1e3a5f]">✅ Frequência no ano</p>
          <p className="mt-1">{f.dias} dias letivos com chamada</p>
          <p>{f.faltas} falta(s) · {f.justificadas} justificada(s)</p>
          <p className="text-xs text-neutral-500">Mínimo exigido: {FREQUENCIA_MINIMA}%</p>
        </div>
        <div className="rounded-xl bg-[#f0f4f8] p-3 text-sm">
          <p className="font-extrabold text-[#1e3a5f]">📝 Ocorrências no ano</p>
          <p className="mt-1">⭐ {dados.ocorrencias.elogios} elogio(s)</p>
          <p>⚠️ {dados.ocorrencias.outras} outra(s) ocorrência(s)</p>
        </div>
        <div className="rounded-xl p-3 text-sm text-white" style={{ background: dados.resultado.cor }}>
          <p className="font-extrabold">🎓 {dados.resultado.texto}</p>
          <p className="mt-1 text-justify text-xs opacity-95">{dados.resultado.explicacao}</p>
        </div>
      </div>

      <p className="mt-3 text-justify text-[11px] text-neutral-500">
        Média para aprovação: {MEDIA_APROVACAO.toFixed(1).replace(".", ",")} em cada disciplina. Frequência mínima de {FREQUENCIA_MINIMA}% (Lei nº 9.394/1996, art. 24).
        Boletim informativo para a família; o registro oficial do aluno é o da secretaria escolar.
      </p>
      <div className="mt-10 hidden grid-cols-2 gap-16 text-center text-xs print:grid">
        <div className="border-t border-black pt-1">Direção</div>
        <div className="border-t border-black pt-1">Secretaria escolar</div>
      </div>
    </div>
  );
}
