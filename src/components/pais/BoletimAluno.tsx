import Link from "next/link";
import { TIPOS_OCORRENCIA, type Boletim } from "@/lib/pais";

// Boletim do aluno (18/12/2026): o mesmo desenho no painel do professor e no Portal dos Pais.
// Só notas OFICIAIS por disciplina, frequência e ocorrências. Imprime em uma folha A4.

const fData = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "UTC" });
const corNota = (n: number) => (n >= 7 ? "#16a34a" : n >= 5 ? "#d97706" : "#dc2626");

export function SeletorPeriodo({ base, tipo, rotulo, anterior, proximo, extra = "" }: { base: string; tipo: string; rotulo: string; anterior: string; proximo: string; extra?: string }) {
  const aba = (t: string, n: string) => (
    <Link key={t} href={`${base}?periodo=${t}${extra}`} className={`rounded-lg px-4 py-2 text-sm font-bold ${tipo === t ? "bg-[#1e3a5f] text-white" : "bg-white text-[#1e3a5f] ring-1 ring-neutral-200"}`}>{n}</Link>
  );
  return (
    <div className="flex flex-wrap items-center gap-2 print:hidden">
      {aba("semana", "Semana")}{aba("mes", "Mês")}{aba("semestre", "Semestre")}{aba("ano", "Ano todo")}
      <div className="ml-auto flex items-center gap-2">
        <Link href={`${base}?periodo=${tipo}&ref=${anterior}${extra}`} className="rounded-lg bg-white px-3 py-2 text-sm font-bold text-[#1e3a5f] ring-1 ring-neutral-200">◀</Link>
        <span className="min-w-[180px] text-center text-sm font-bold text-[#1e3a5f]">{rotulo}</span>
        <Link href={`${base}?periodo=${tipo}&ref=${proximo}${extra}`} className="rounded-lg bg-white px-3 py-2 text-sm font-bold text-[#1e3a5f] ring-1 ring-neutral-200">▶</Link>
      </div>
    </div>
  );
}

export default function BoletimAluno({ boletim, aluno, turma, escola, rotulo, linkDisciplina }: { boletim: Boletim; aluno: string; turma: string; escola: string; rotulo: string; linkDisciplina?: string }) {
  const f = boletim.frequencia;
  return (
    <div className="boletim rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5 print:rounded-none print:shadow-none print:ring-0">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-neutral-200 pb-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-[#f5a623]">{escola}</p>
          <h2 className="text-xl font-extrabold text-[#1e3a5f]">Boletim · {rotulo}</h2>
          <p className="text-sm text-neutral-600"><b className="uppercase">{aluno}</b> · {turma}</p>
        </div>
        <div className="text-right">
          <p className="text-3xl font-extrabold" style={{ color: boletim.mediaGeral === null ? "#94a3b8" : corNota(boletim.mediaGeral) }}>{boletim.mediaGeral === null ? "—" : boletim.mediaGeral.toFixed(1)}</p>
          <p className="text-xs text-neutral-500">média geral</p>
        </div>
      </div>

      <h3 className="mt-4 text-sm font-extrabold uppercase text-[#1e3a5f]">📘 Notas por disciplina</h3>
      {boletim.disciplinas.length ? (
        <table className="mt-2 w-full text-sm">
          <thead><tr className="text-left text-xs uppercase text-neutral-500"><th className="py-1">Disciplina</th><th>Avaliações</th><th className="text-right">Média</th></tr></thead>
          <tbody>
            {boletim.disciplinas.map((d) => (
              <tr key={d.disciplina} className="border-t border-neutral-100 align-top">
                <td className="py-2 font-bold text-[#1e3a5f]">{linkDisciplina ? <Link href={linkDisciplina + encodeURIComponent(d.disciplina)} className="underline decoration-[#f5a623] decoration-2 underline-offset-4 hover:text-[#f5a623] print:no-underline">{d.disciplina} ›</Link> : d.disciplina}</td>
                <td className="py-2">
                  <div className="flex flex-wrap gap-1.5">
                    {d.notas.map((n, i) => (
                      <span key={i} className="rounded-md bg-neutral-100 px-2 py-0.5 text-xs">{n.avaliacao} ({fData(n.data)}): <b style={{ color: corNota(n.valor) }}>{n.valor.toFixed(1)}</b></span>
                    ))}
                  </div>
                </td>
                <td className="py-2 text-right text-base font-extrabold" style={{ color: corNota(d.media) }}>{d.media.toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="mt-2 rounded-lg bg-neutral-50 p-3 text-sm text-neutral-500">Nenhuma nota lançada neste período.</p>
      )}

      <h3 className="mt-5 text-sm font-extrabold uppercase text-[#1e3a5f]">✅ Frequência</h3>
      {f.dias ? (
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-xl bg-[#f0f4f8] p-3 text-center"><p className="text-2xl font-extrabold text-[#1e3a5f]">{f.percentual}%</p><p className="text-xs text-neutral-500">frequência</p></div>
          <div className="rounded-xl bg-[#f0fdf4] p-3 text-center"><p className="text-2xl font-extrabold text-[#16a34a]">{f.presentes}</p><p className="text-xs text-neutral-500">presenças</p></div>
          <div className="rounded-xl bg-[#fef2f2] p-3 text-center"><p className="text-2xl font-extrabold text-[#dc2626]">{f.faltas}</p><p className="text-xs text-neutral-500">faltas</p></div>
          <div className="rounded-xl bg-[#fffbeb] p-3 text-center"><p className="text-2xl font-extrabold text-[#d97706]">{f.justificadas}</p><p className="text-xs text-neutral-500">justificadas</p></div>
        </div>
      ) : (
        <p className="mt-2 rounded-lg bg-neutral-50 p-3 text-sm text-neutral-500">Nenhuma chamada registrada neste período.</p>
      )}
      {f.diasFalta.length > 0 && <p className="mt-2 text-xs text-neutral-600">Dias de falta: {f.diasFalta.map(fData).join(", ")}</p>}

      <h3 className="mt-5 text-sm font-extrabold uppercase text-[#1e3a5f]">📝 Ocorrências</h3>
      {boletim.ocorrencias.length ? (
        <ul className="mt-2 space-y-2">
          {boletim.ocorrencias.map((o) => {
            const t = TIPOS_OCORRENCIA[o.tipo];
            return (
              <li key={o.id} className="rounded-lg border-l-4 bg-neutral-50 p-3 text-sm" style={{ borderColor: t.cor }}>
                <p className="font-bold" style={{ color: t.cor }}>{t.icone} {t.rotulo} · {fData(o.data)}</p>
                <p className="mt-0.5 whitespace-pre-line text-justify text-neutral-700">{o.descricao}</p>
                <p className="mt-0.5 text-xs text-neutral-400">Registrado por {o.por}</p>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-2 rounded-lg bg-neutral-50 p-3 text-sm text-neutral-500">Nenhuma ocorrência neste período.</p>
      )}
    </div>
  );
}
