"use client";

import { useState } from "react";

// Linhas do boletim da semana/mês/semestre (18/12/2026). Igual ao boletim do ano: as notas
// ficam escondidas e só aparecem quando clica no nome da disciplina. Na impressão sai tudo.

type Linha = { disciplina: string; media: number; notas: { avaliacao: string; data: string; valor: number }[] };

const fData = (d: string) => d.split("-").reverse().slice(0, 2).join("/");
const corNota = (n: number) => (n >= 7 ? "#16a34a" : n >= 5 ? "#d97706" : "#dc2626");

export default function LinhasPeriodo({ disciplinas, interativo }: { disciplinas: Linha[]; interativo: boolean }) {
  const [abertas, setAbertas] = useState<Record<string, boolean>>({});
  return (
    <>
      {disciplinas.map((d) => {
        const aberta = !interativo || abertas[d.disciplina];
        const vis = aberta ? "" : "invisible print:visible";
        return (
          <tr key={d.disciplina} className="border-t border-neutral-100 align-top">
            <td className="py-2 font-bold text-[#1e3a5f]">
              {interativo ? (
                <button
                  type="button"
                  onClick={() => setAbertas((a) => ({ ...a, [d.disciplina]: !a[d.disciplina] }))}
                  className="text-left underline decoration-[#f5a623] decoration-2 underline-offset-4 hover:text-[#f5a623] print:no-underline"
                >
                  {d.disciplina} <span className="print:hidden">{aberta ? "▾" : "›"}</span>
                </button>
              ) : (
                d.disciplina
              )}
            </td>
            <td className={`py-2 ${vis}`}>
              <div className="flex flex-wrap gap-1.5">
                {d.notas.map((n, i) => (
                  <span key={i} className="rounded-md bg-neutral-100 px-2 py-0.5 text-xs">{n.avaliacao} ({fData(n.data)}): <b style={{ color: corNota(n.valor) }}>{n.valor.toFixed(1)}</b></span>
                ))}
              </div>
            </td>
            <td className={`py-2 text-right text-base font-extrabold ${vis}`} style={{ color: corNota(d.media) }}>{d.media.toFixed(1)}</td>
          </tr>
        );
      })}
    </>
  );
}
