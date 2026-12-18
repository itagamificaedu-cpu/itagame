"use client";

import { useState } from "react";

// Linhas do boletim do ano (18/12/2026). Pedido do Genezio: na tela, as notas ficam escondidas
// e só aparecem quando o pai (ou o admin) clica no nome da disciplina. Nota que ainda não foi
// lançada fica em branco. Na impressão o boletim sai completo, com todas as notas.

type Linha = { disciplina: string; bimestres: (number | null)[]; final: number | null; aprovado: boolean; bimestresFechados: number };

export default function LinhasDisciplinas({ disciplinas, media, interativo }: { disciplinas: Linha[]; media: number; interativo: boolean }) {
  const [abertas, setAbertas] = useState<Record<string, boolean>>({});
  const fmt = (n: number | null) => (n === null ? "" : n.toFixed(1).replace(".", ","));
  const cor = (n: number | null) => (n === null ? "#94a3b8" : n >= media ? "#1e3a5f" : "#dc2626");

  return (
    <>
      {disciplinas.map((d, i) => {
        const aberta = !interativo || abertas[d.disciplina];
        // Escondida na tela, mas sempre visível na impressão.
        const vis = aberta ? "" : "invisible print:visible";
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
            {d.bimestres.map((b, j) => (
              <td key={j} className={`px-2 py-2 text-center font-semibold ${vis}`} style={{ color: cor(b) }}>{fmt(b)}</td>
            ))}
            <td className={`px-2 py-2 text-center text-base font-extrabold ${vis}`} style={{ color: cor(d.final) }}>{fmt(d.final)}</td>
            <td className={`px-3 py-2 text-center text-xs font-bold ${vis}`} style={{ color: d.aprovado ? "#16a34a" : "#dc2626" }}>
              {d.final === null ? "" : d.aprovado ? "Aprovado(a)" : d.bimestresFechados < 4 ? "Em andamento" : "Recuperação"}
            </td>
          </tr>
        );
      })}
    </>
  );
}
