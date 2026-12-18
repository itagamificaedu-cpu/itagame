import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { diaDe, hojeFortaleza, paraData } from "@/lib/datasPresenca";
import { nomeDaTurma } from "@/lib/registroAula";
import { TIPOS_OCORRENCIA, type TipoOcorrenciaChave } from "@/lib/pais";

// Visão geral do Boletim e Pais (18/12/2026): tudo de todas as turmas numa tela só,
// para o administrador/coordenação ver de forma clara.
type TurmaBase = { id: string; nome: string; serie: string };

const fData = (d: Date) => diaDe(d).split("-").reverse().slice(0, 2).join("/");

function Cartao({ valor, rotulo, cor, sub }: { valor: string | number; rotulo: string; cor: string; sub?: string }) {
  return (
    <div className="rounded-2xl bg-white p-4 text-center shadow-sm ring-1 ring-black/5">
      <p className="text-3xl font-extrabold" style={{ color: cor }}>{valor}</p>
      <p className="text-sm font-semibold text-neutral-600">{rotulo}</p>
      {sub && <p className="text-xs text-neutral-400">{sub}</p>}
    </div>
  );
}

export default async function VisaoGeral({ turmas }: { turmas: TurmaBase[] }) {
  const ids = turmas.map((t) => t.id);
  const inicioMes = paraData(hojeFortaleza().slice(0, 7) + "-01");
  const [alunos, ocorrMes, notasMes, ultimas] = await Promise.all([
    prisma.aluno.findMany({ where: { turmaId: { in: ids } }, select: { id: true, turmaId: true, responsaveis: { select: { responsavel: { select: { id: true, ultimoAcessoEm: true } } } } } }),
    prisma.ocorrencia.groupBy({ by: ["turmaId"], where: { turmaId: { in: ids }, data: { gte: inicioMes } }, _count: true }),
    prisma.notaOficial.groupBy({ by: ["turmaId"], where: { turmaId: { in: ids }, data: { gte: inicioMes } }, _count: true }),
    prisma.ocorrencia.findMany({ where: { turmaId: { in: ids } }, orderBy: [{ data: "desc" }, { criadaEm: "desc" }], take: 10, select: { id: true, tipo: true, data: true, descricao: true, registradaPorNome: true, aluno: { select: { id: true, nome: true, turmaId: true } } } }),
  ]);
  const idsAlunos = alunos.map((a) => a.id);
  const ultimosAvisos = await prisma.notificacao.findMany({
    where: { alunoId: { in: idsAlunos } },
    orderBy: { criadaEm: "desc" },
    take: 10,
    select: { id: true, titulo: true, criadaEm: true, lidaEm: true, whatsapp: true, responsavel: { select: { nome: true } } },
  });
  const naoLidos = await prisma.notificacao.count({ where: { alunoId: { in: idsAlunos }, lidaEm: null } });

  const comResp = alunos.filter((a) => a.responsaveis.length).length;
  const pais = new Map<string, Date | null>();
  for (const a of alunos) for (const v of a.responsaveis) pais.set(v.responsavel.id, v.responsavel.ultimoAcessoEm);
  const entraram = [...pais.values()].filter(Boolean).length;
  const totalOcorrMes = ocorrMes.reduce((s, x) => s + x._count, 0);
  const nomeTurma = new Map(turmas.map((t) => [t.id, nomeDaTurma(t)]));
  const porTurma = turmas.map((t) => {
    const da = alunos.filter((a) => a.turmaId === t.id);
    return {
      t, alunos: da.length, comResp: da.filter((a) => a.responsaveis.length).length,
      ocorr: ocorrMes.find((x) => x.turmaId === t.id)?._count ?? 0,
      notas: notasMes.find((x) => x.turmaId === t.id)?._count ?? 0,
    };
  });


  return (
    <section className="mt-5 space-y-4">
      <h2 className="text-lg font-extrabold text-[#1e3a5f]">📋 Visão geral de todas as turmas</h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Cartao valor={`${comResp}/${alunos.length}`} rotulo="alunos com responsável" cor="#1e3a5f" sub={alunos.length ? `${Math.round((comResp / alunos.length) * 100)}% cadastrados` : undefined} />
        <Cartao valor={`${entraram}/${pais.size}`} rotulo="pais já entraram no portal" cor="#16a34a" />
        <Cartao valor={totalOcorrMes} rotulo="ocorrências no mês" cor="#dc2626" />
        <Cartao valor={naoLidos} rotulo="avisos ainda não lidos" cor="#f5a623" />
      </div>

      <div className="overflow-x-auto rounded-2xl bg-white p-4 shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase text-neutral-500">
              <th className="py-2">Turma</th><th className="text-center">Alunos</th><th className="text-center">Com responsável</th><th className="text-center">Ocorrências no mês</th><th className="text-center">Notas no mês</th><th />
            </tr>
          </thead>
          <tbody>
            {porTurma.map((x) => (
              <tr key={x.t.id} className="border-t border-neutral-100">
                <td className="py-2 font-bold text-[#1e3a5f]">{nomeDaTurma(x.t)}</td>
                <td className="text-center">{x.alunos}</td>
                <td className="text-center"><span className={x.comResp < x.alunos ? "font-bold text-[#dc2626]" : "font-bold text-[#16a34a]"}>{x.comResp}</span></td>
                <td className="text-center">{x.ocorr || "—"}</td>
                <td className="text-center">{x.notas || "—"}</td>
                <td className="text-right"><Link href={`/painel/pais?turma=${x.t.id}#turma`} className="rounded-lg bg-[#f0f4f8] px-3 py-1.5 text-xs font-bold text-[#1e3a5f]">Abrir ›</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="font-extrabold text-[#1e3a5f]">📝 Últimas ocorrências</p>
          {ultimas.length === 0 && <p className="mt-2 text-sm text-neutral-500">Nenhuma ainda.</p>}
          <ul className="mt-2 space-y-2">
            {ultimas.map((o) => {
              const t = TIPOS_OCORRENCIA[o.tipo as TipoOcorrenciaChave];
              return (
                <li key={o.id}>
                  <Link href={`/painel/pais/aluno/${o.aluno.id}`} className="block rounded-lg border-l-4 bg-neutral-50 p-2.5 text-sm hover:bg-[#fffbeb]" style={{ borderColor: t.cor }}>
                    <span className="font-bold text-[#1e3a5f]">{o.aluno.nome}</span> <span className="text-xs text-neutral-500">· {nomeTurma.get(o.aluno.turmaId)} · {fData(o.data)}</span>
                    <span className="block text-xs" style={{ color: t.cor }}>{t.icone} {t.rotulo} <span className="text-neutral-500">por {o.registradaPorNome}</span></span>
                    <span className="block truncate text-neutral-700">{o.descricao}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="font-extrabold text-[#1e3a5f]">🔔 Últimos avisos aos pais</p>
          {ultimosAvisos.length === 0 && <p className="mt-2 text-sm text-neutral-500">Nenhum ainda.</p>}
          <ul className="mt-2 space-y-2">
            {ultimosAvisos.map((a) => (
              <li key={a.id} className="flex items-center gap-2 rounded-lg bg-neutral-50 p-2.5 text-sm">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold text-[#1e3a5f]">{a.titulo}</span>
                  <span className="block text-xs text-neutral-500">{a.responsavel.nome} · {fData(a.criadaEm)}</span>
                </span>
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${a.lidaEm ? "bg-[#dcfce7] text-[#16a34a]" : "bg-[#fef3c7] text-[#b45309]"}`}>{a.lidaEm ? "✔ leu" : "não leu"}</span>
                <span className="rounded-full bg-white px-2 py-0.5 text-[11px] text-neutral-500 ring-1 ring-neutral-200">{a.whatsapp === "enviado" ? "📲 zap ok" : a.whatsapp === "sem_numero" ? "sem zap" : "📲 falta zap"}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
