import Link from "next/link";
import { exigirAssinaturaAtiva } from "@/lib/acessoDados";
import { prisma } from "@/lib/prisma";
import { marcarTodosPresentes } from "@/app/actions/presenca";
import { hojeFortaleza, paraData, diaDe, dataPorExtenso } from "@/lib/datasPresenca";
import ChamadaCliente from "./ChamadaCliente";

// Presença (etapa 5 da unificação, 10/12/2026): chamada por turma e dia.

export default async function PaginaPresenca({
  searchParams,
}: {
  searchParams: Promise<{ turma?: string; data?: string }>;
}) {
  const sessao = await exigirAssinaturaAtiva();
  const { turma: turmaParam, data: dataParam } = await searchParams;
  const hoje = hojeFortaleza();
  const dia = dataParam && /^\d{4}-\d{2}-\d{2}$/.test(dataParam) && dataParam <= hoje ? dataParam : hoje;

  if (sessao.colaborador) {
    return (
      <main className="px-6 py-10">
        <p className="text-neutral-600">Este acesso não faz chamada.</p>
      </main>
    );
  }

  const turmas = await prisma.turma.findMany({
    where: { professorId: sessao.userId },
    orderBy: { nome: "asc" },
    select: { id: true, nome: true, serie: true, _count: { select: { alunos: true } } },
  });
  const turma = turmas.find((t) => t.id === turmaParam) ?? null;

  const [alunos, marcacoes, historico] = turma
    ? await Promise.all([
        prisma.aluno.findMany({ where: { turmaId: turma.id }, orderBy: { nome: "asc" }, select: { id: true, nome: true } }),
        prisma.presenca.findMany({ where: { turmaId: turma.id, data: paraData(dia) }, select: { alunoId: true, status: true, origem: true } }),
        prisma.presenca.groupBy({
          by: ["data", "status"],
          where: { turmaId: turma.id },
          _count: { _all: true },
          orderBy: { data: "desc" },
          take: 60,
        }),
      ])
    : [[], [], []];

  const statusDe = Object.fromEntries(marcacoes.map((m) => [m.alunoId, { status: m.status, origem: m.origem }]));
  const conta = (s: string) => marcacoes.filter((m) => m.status === s).length;
  const semMarcar = alunos.length - marcacoes.length;

  const dias = new Map<string, { presente: number; falta: number; justificada: number }>();
  for (const h of historico) {
    const d = diaDe(h.data);
    const linha = dias.get(d) ?? { presente: 0, falta: 0, justificada: 0 };
    linha[h.status] += h._count._all;
    dias.set(d, linha);
  }

  const cartoes = [
    { rotulo: "Presentes", valor: conta("presente"), cor: "#27ae60" },
    { rotulo: "Faltas", valor: conta("falta"), cor: "#e74c3c" },
    { rotulo: "Justificadas", valor: conta("justificada"), cor: "#f5a623" },
    { rotulo: "Sem marcar", valor: semMarcar, cor: "#94a3b8" },
  ];

  return (
    <main className="px-4 pb-12 pt-6 sm:px-8 lg:pt-8">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-[#1e3a5f]">Presença</h1>
            <p className="text-sm text-neutral-500">Chamada da turma, à mão, pela carteirinha da Sala ou pelo rosto.</p>
          </div>
          <div className="flex flex-wrap gap-2">
          <Link
            href={`/painel/presenca/rosto${turma ? `?turma=${turma.id}` : ""}`}
            className="rounded-lg bg-[#1e3a5f] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#162d4a]"
          >
            🙂 Chamada por rosto
          </Link>
          <Link
            href="/painel/presenca/scanner"
            className="rounded-lg bg-[#f5a623] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:brightness-105"
          >
            📷 Scanner da carteirinha
          </Link>
          </div>
        </div>

        <form className="mt-6 flex flex-wrap items-end gap-3 rounded-xl bg-white p-4 shadow-sm">
          <label className="flex-1 min-w-[200px] text-sm font-semibold text-[#1e3a5f]">
            Turma
            <select name="turma" defaultValue={turma?.id ?? ""} className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm">
              <option value="" disabled>
                Escolha a turma
              </option>
              {turmas.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nome} ({t._count.alunos} alunos)
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-semibold text-[#1e3a5f]">
            Dia
            <input type="date" name="data" defaultValue={dia} max={hoje} className="mt-1 block rounded-lg border border-neutral-300 px-3 py-2 text-sm" />
          </label>
          <button className="rounded-lg bg-[#1e3a5f] px-5 py-2 text-sm font-bold text-white hover:bg-[#162d4a]">Abrir chamada</button>
        </form>

        {!turma ? (
          <div className="mt-6 rounded-xl border border-dashed border-neutral-300 bg-white p-10 text-center text-sm text-neutral-500">
            Escolha a turma e o dia para fazer a chamada.
          </div>
        ) : (
          <>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <p className="font-bold text-[#1e3a5f]">
                {turma.nome} · {dataPorExtenso(dia)}
              </p>
              {semMarcar > 0 && (
                <form action={marcarTodosPresentes.bind(null, turma.id, dia)}>
                  <button className="rounded-lg border border-[#27ae60] px-4 py-2 text-sm font-bold text-[#1e8a4c] hover:bg-[#27ae60]/10">
                    ✅ Marcar os {semMarcar} restantes como presentes
                  </button>
                </form>
              )}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {cartoes.map((c) => (
                <div key={c.rotulo} className="rounded-xl border-l-4 bg-white p-4 shadow-sm" style={{ borderColor: c.cor }}>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">{c.rotulo}</p>
                  <p className="text-2xl font-extrabold text-[#1e3a5f]">{c.valor}</p>
                </div>
              ))}
            </div>

            <ChamadaCliente turmaId={turma.id} dia={dia} alunos={alunos} marcacoes={statusDe} />

            {dias.size > 0 && (
              <section className="mt-6 rounded-xl bg-white p-6 shadow-sm">
                <h2 className="font-bold text-[#1e3a5f]">Últimos dias desta turma</h2>
                <table className="mt-3 w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs uppercase tracking-wider text-neutral-500">
                      <th className="py-2">Dia</th>
                      <th>Presentes</th>
                      <th>Faltas</th>
                      <th>Justificadas</th>
                      <th>Frequência</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...dias.entries()].slice(0, 15).map(([d, l]) => {
                      const total = l.presente + l.falta + l.justificada;
                      return (
                        <tr key={d} className="border-t border-neutral-100">
                          <td className="py-2">
                            <Link href={`/painel/presenca?turma=${turma.id}&data=${d}`} className="font-semibold text-[#1e3a5f] hover:underline">
                              {d.split("-").reverse().join("/")}
                            </Link>
                          </td>
                          <td>{l.presente}</td>
                          <td>{l.falta}</td>
                          <td>{l.justificada}</td>
                          <td className="font-semibold">{total ? Math.round(((l.presente + l.justificada) / total) * 100) : 0}%</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}
