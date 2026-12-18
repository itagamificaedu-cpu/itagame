"use client";

import { useState } from "react";

// Linhas do boletim da semana/mês/semestre (18/12/2026). Mesmo modelo do boletim do ano:
// 1º a 4º bimestre, média e situação. Pedido do Genezio: em qualquer aba aparecem TODAS as
// notas que o aluno já tem no ano; bimestre sem nota fica em branco. As notas ficam escondidas
// e aparecem quando clica no nome da disciplina. Na impressão sai tudo.

type Linha = { disciplina: string; bimestres: (number | null)[]; final: number | null };

export default function LinhasPeriodo({ disciplinas, media, interativo }: { disciplinas: Linha[]; media: number; interativo: boolean }) {
  const [abertas, setAbertas] = useState<Record<string, boolean>>({});
  const fmt = (n: number | null) => (n === null ? "" : n.toFixed(1).replace(".", ","));
  const cor = (n: number | null) => (n === null ? "#94a3b8" : n >= media ? "#1e3a5f" : "#dc2626");

  return (
    <>
      {disciplinas.map((d, i) => {
        const aberta = !interativo || abertas[d.disciplina];
        const vis = aberta ? "" : "invisible print:visible";
        const caixa = "inline-flex h-9 w-14 items-center justify-center rounded-lg bg-white font-semibold ring-1 ring-neutral-200";
        const bims = d.bimestres;
        const m = d.final;
        return (
          <tr key={d.disciplina} className={`border-b border-neutral-200 ${i % 2 ? "bg-[#f0f4f8]" : "bg-white"}`}>
            <td className="px-3 py-2 font-bold text-[#1e3a5f]">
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
            {bims.map((b, j) => (
              <td key={j} className="px-1.5 py-2 text-center">
                <span className={caixa}><span className={vis} style={{ color: cor(b) }}>{fmt(b)}</span></span>
              </td>
            ))}
            <td className="px-1.5 py-2 text-center">
              <span className={`${caixa} !bg-[#e8eef6] text-base font-extrabold`}><span className={vis} style={{ color: cor(m) }}>{fmt(m)}</span></span>
            </td>
            <td className="px-2 py-2 text-center">
              {m !== null && <span className={`${vis} inline-block rounded-full px-2.5 py-1 text-[11px] font-bold`} style={{ background: m >= media ? "#dcfce7" : "#fee2e2", color: m >= media ? "#15803d" : "#b91c1c" }}>
                {m >= media ? "Acima da média" : "Abaixo da média"}
              </span>}
            </td>
          </tr>
        );
      })}
    </>
  );
}
