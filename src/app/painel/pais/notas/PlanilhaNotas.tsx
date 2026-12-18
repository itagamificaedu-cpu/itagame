// Planilha da turma (18/12/2026): visão do sistema, só para quem lança as notas.
// Em cada bimestre: coluna da nota Semanal, da nota Mensal e a nota do Bimestre que vai para o
// boletim. A regra oficial que junta semanal + mensal ainda não saiu; por enquanto a nota do
// bimestre é a média de todas as notas lançadas nele (a mesma conta do boletim).
// O boletim dos pais NÃO mostra semanal/mensal, só os bimestres.

type Nota = { alunoId: string; disciplina: string; tipo: string; data: string; valor: number };

const media = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const fmt = (n: number | null) => (n === null ? "" : n.toFixed(1).replace(".", ","));
const cor = (n: number | null) => (n === null ? "" : n >= 6 ? "#1e3a5f" : "#dc2626");
const bimestreDe = (d: string) => Math.floor((Number(d.slice(5, 7)) - 1) / 3);

export default function PlanilhaNotas({ turmaId, alunos, notas, disciplinas, disc, ano }: { turmaId: string; alunos: { id: string; nome: string }[]; notas: Nota[]; disciplinas: string[]; disc?: string; ano: string }) {
  const disciplina = disc && disciplinas.includes(disc) ? disc : disciplinas[0];
  const doAno = notas.filter((n) => n.disciplina === disciplina && n.data.startsWith(ano));
  const caixa = "inline-flex h-8 w-11 items-center justify-center rounded-md ring-1 ring-neutral-200";

  return (
    <div className="mt-6 rounded-xl bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-lg font-extrabold text-[#1e3a5f]">📊 Planilha da turma · {ano}</p>
        <form className="ml-auto flex items-center gap-2">
          <input type="hidden" name="turma" value={turmaId} />
          <select name="disc" defaultValue={disciplina} className="rounded-lg border border-neutral-200 px-3 py-2 text-sm">
            {disciplinas.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
          <button className="rounded-lg bg-[#1e3a5f] px-4 py-2 text-sm font-bold text-white">Ver</button>
        </form>
      </div>
      <p className="mt-1 text-justify text-xs text-neutral-500">
        Sem = média das notas semanais · Men = média das notas mensais · Bim = nota do bimestre, a que vai para o boletim.
        A regra oficial que junta semanal e mensal ainda não foi definida: por enquanto o Bim é a média de todas as notas do bimestre.
      </p>
      {!disciplina ? (
        <p className="mt-3 text-sm text-neutral-500">Nenhuma nota lançada ainda.</p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full border-collapse text-center text-sm">
            <thead>
              <tr className="bg-[#1e3a5f] text-white">
                <th rowSpan={2} className="px-3 py-2 text-left">Aluno</th>
                {[1, 2, 3, 4].map((b) => <th key={b} colSpan={3} className="border-l border-white/20 px-2 py-1.5">{b}º Bimestre</th>)}
                <th rowSpan={2} className="border-l border-white/20 px-2">Média</th>
              </tr>
              <tr className="bg-[#2b4c75] text-[11px] text-white/90">
                {[1, 2, 3, 4].flatMap((b) => [
                  <th key={`${b}s`} className="border-l border-white/20 px-1 py-1">Sem</th>,
                  <th key={`${b}m`} className="px-1">Men</th>,
                  <th key={`${b}b`} className="px-1 text-[#f5a623]">Bim</th>,
                ])}
              </tr>
            </thead>
            <tbody>
              {alunos.map((a, i) => {
                const minhas = doAno.filter((n) => n.alunoId === a.id);
                const bims = [0, 1, 2, 3].map((b) => {
                  const doBim = minhas.filter((n) => bimestreDe(n.data) === b);
                  return {
                    sem: media(doBim.filter((n) => n.tipo === "semanal").map((n) => n.valor)),
                    men: media(doBim.filter((n) => n.tipo !== "semanal").map((n) => n.valor)),
                    bim: media(doBim.map((n) => n.valor)),
                  };
                });
                const final = media(bims.map((b) => b.bim).filter((x): x is number => x !== null));
                return (
                  <tr key={a.id} className={`border-b border-neutral-200 ${i % 2 ? "bg-[#f0f4f8]" : "bg-white"}`}>
                    <td className="px-3 py-1.5 text-left font-semibold text-neutral-800">{a.nome}</td>
                    {bims.flatMap((b, j) => [
                      <td key={`${j}s`} className="border-l border-neutral-200 px-1 py-1.5"><span className={`${caixa} bg-white`} style={{ color: cor(b.sem) }}>{fmt(b.sem)}</span></td>,
                      <td key={`${j}m`} className="px-1 py-1.5"><span className={`${caixa} bg-white`} style={{ color: cor(b.men) }}>{fmt(b.men)}</span></td>,
                      <td key={`${j}b`} className="px-1 py-1.5"><span className={`${caixa} bg-[#fef3c7] font-extrabold`} style={{ color: cor(b.bim) }}>{fmt(b.bim)}</span></td>,
                    ])}
                    <td className="border-l border-neutral-200 px-2 py-1.5"><span className={`${caixa} bg-[#e8eef6] font-extrabold`} style={{ color: cor(final) }}>{fmt(final)}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
