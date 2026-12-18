"use client";

import { useState } from "react";

// Linhas do boletim da semana/mês/semestre (18/12/2026). Mesmo modelo do boletim do ano:
// 1º a 4º bimestre, média e situação. Só aparecem as notas lançadas no período escolhido
// (o bimestre vem da data do lançamento); o resto fica em branco. As notas ficam escondidas
// e aparecem quando clica no nome da disciplina. Na impressão sai tudo.

type Linha = { disciplina: string; media: number; notas: { avaliacao: string; data: string; valor: number }[] };

const bimestreDe = (data: string) => Math.floor((Number(data.slice(5, 7)) - 1) / 3);

export default function LinhasPeriodo({ disciplinas, media, interativo }: { disciplinas: Linha[]; media: number; interativo: boolean }) {
  const [abertas, setAbertas] = useState<Record<string, boolean>>({});
  const fmt = (n: number | null) => (n === null ? "" : n.toFixed(1).replace(".", ","));
  const cor = (n: number | null) => (n === null ? "#94a3b8" : n >= media ? "#1e3a5f" : "#dc2626");

  return (
    <>
      {disciplinas.map((d, i) => {
        const aberta = !interativo || abertas[d.disciplina];
        const vis = aberta ? "" : "invisible print:visible";
        const bims = [0, 1, 2, 3].map((b) => {
          const v = d.notas.filter((n) => bimestreDe(n.data) === b).map((n) => n.valor);
          return v.length ? v.reduce((a, x) => a + x, 0) / v.length : null;
        });
        return (
          <tr key={d.disciplina} className={i % 2 ? "bg-[#f0f4f8]" : "bg-white"}>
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
              <td key={j} className={`px-2 py-2 text-center font-semibold ${vis}`} style={{ color: cor(b) }}>{fmt(b)}</td>
            ))}
            <td className={`px-2 py-2 text-center text-base font-extrabold ${vis}`} style={{ color: cor(d.media) }}>{fmt(d.media)}</td>
            <td className={`px-3 py-2 text-center text-xs font-bold ${vis}`} style={{ color: d.media >= media ? "#16a34a" : "#dc2626" }}>
              {d.media >= media ? "Acima da média" : "Abaixo da média"}
            </td>
          </tr>
        );
      })}
    </>
  );
}
