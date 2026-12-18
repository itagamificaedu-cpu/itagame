import Link from "next/link";
import { exigirAssinaturaAtiva } from "@/lib/acessoDados";
import { prisma } from "@/lib/prisma";
import { hojeFortaleza, paraData } from "@/lib/datasPresenca";
import { nomeDaTurma } from "@/lib/registroAula";
import { inicioFilaWhatsapp, podeVerTurma, turmasDoBoletim, whatsappAutomaticoLigado } from "@/lib/pais";
import { NovidadeTurma, AvisarBoletimTurma } from "./AcoesTurma";
import VisaoGeral from "./VisaoGeral";

// Boletim e Pais (18/12/2026): escolhe a turma, vê cada aluno com os responsáveis e as ocorrências.

export default async function PaginaPais({ searchParams }: { searchParams: Promise<{ turma?: string }> }) {
  const sessao = await exigirAssinaturaAtiva();
  if (sessao.colaborador) return <main className="px-6 py-10 text-neutral-600">Este acesso não mexe no boletim.</main>;
  const { turma: turmaParam } = await searchParams;
  const turmas = await turmasDoBoletim(sessao);
  const turma = turmas.find((t) => t.id === turmaParam) ?? turmas[0] ?? null;
  const pendentesWhats = await prisma.notificacao.count({
    where: { whatsapp: "pendente", criadaEm: { gte: inicioFilaWhatsapp() }, alunoId: { in: (await prisma.aluno.findMany({ where: { turmaId: { in: turmas.map((t) => t.id) } }, select: { id: true } })).map((a) => a.id) } },
  });

  const alunos = turma && (await podeVerTurma(sessao, turma.id))
    ? await prisma.aluno.findMany({
        where: { turmaId: turma.id },
        orderBy: { nome: "asc" },
        select: {
          id: true, nome: true, foto: true,
          _count: { select: { responsaveis: true } },
          ocorrencias: { where: { data: { gte: paraData(hojeFortaleza().slice(0, 7) + "-01") } }, select: { tipo: true } },
        },
      })
    : [];
  const semResponsavel = alunos.filter((a) => !a._count.responsaveis).length;

  return (
    <main className="px-4 pb-12 pt-6 sm:px-8 lg:pt-8">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-[#1e3a5f]">👨‍👩‍👧 Boletim e Pais</h1>
            <p className="max-w-2xl text-justify text-sm text-neutral-500">
              Notas oficiais por disciplina, frequência e ocorrências de cada aluno. Cada responsável recebe um código e uma
              senha para acompanhar o filho no Portal dos Pais e é avisado sempre que houver ocorrência ou novidade.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={`/painel/pais/notas${turma ? `?turma=${turma.id}` : ""}`} className="rounded-lg bg-[#f5a623] px-4 py-2.5 text-sm font-bold text-white shadow-sm">📝 Lançar notas</Link>
            <Link href="/painel/pais/whatsapp" className="rounded-lg bg-[#16a34a] px-4 py-2.5 text-sm font-bold text-white shadow-sm">📲 Avisos no WhatsApp{pendentesWhats ? ` (${pendentesWhats})` : ""}</Link>
          </div>
        </div>

        {!turmas.length ? (
          <p className="mt-6 rounded-xl bg-white p-8 text-center text-neutral-500">Cadastre uma turma primeiro em Turmas e alunos.</p>
        ) : (
          <>
            <VisaoGeral turmas={turmas} />
            <h2 id="turma" className="mt-8 scroll-mt-4 text-lg font-extrabold text-[#1e3a5f]">🔎 Alunos de uma turma</h2>
            <form className="mt-2 flex flex-wrap items-center gap-3 rounded-xl bg-white p-4 shadow-sm">
              <label className="text-sm font-bold text-[#1e3a5f]">Turma</label>
              <select name="turma" defaultValue={turma?.id} className="min-w-[220px] flex-1 rounded-lg border border-neutral-200 px-3 py-2 text-sm">
                {turmas.map((t) => <option key={t.id} value={t.id}>{nomeDaTurma(t)}{t.professorId !== sessao.userId ? " (outro professor)" : ""}</option>)}
              </select>
              <button className="rounded-lg bg-[#1e3a5f] px-4 py-2 text-sm font-bold text-white">Abrir</button>
            </form>

            {turma && (
              <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_340px]">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm text-neutral-600">
                      {alunos.length} alunos · {alunos.length - semResponsavel} com responsável cadastrado
                      {semResponsavel ? <b className="text-[#dc2626]"> · faltam {semResponsavel}</b> : null}
                    </p>
                    <Link href={`/painel/pais/cartas?turma=${turma.id}`} className="rounded-lg bg-white px-3 py-2 text-sm font-bold text-[#1e3a5f] ring-1 ring-neutral-200">🖨️ Cartas de acesso dos pais</Link>
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {alunos.map((a) => (
                      <Link key={a.id} href={`/painel/pais/aluno/${a.id}`} className="flex items-center gap-3 rounded-xl bg-white p-3 shadow-sm ring-1 ring-black/5 hover:ring-[#f5a623]">
                        {a.foto ? <img src={a.foto} alt="" className="h-11 w-11 rounded-full object-cover" /> : <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#1e3a5f] text-lg font-bold text-white">{a.nome.charAt(0)}</span>}
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-bold text-[#1e3a5f]">{a.nome}</span>
                          <span className="block text-xs text-neutral-500">
                            {a._count.responsaveis ? `👪 ${a._count.responsaveis} responsável(is)` : <span className="text-[#dc2626]">sem responsável</span>}
                            {a.ocorrencias.length ? ` · ${a.ocorrencias.length} ocorrência(s) no mês` : ""}
                          </span>
                        </span>
                        <span className="text-[#f5a623]">›</span>
                      </Link>
                    ))}
                  </div>
                </div>
                <div className="space-y-4">
                  <NovidadeTurma turmaId={turma.id} turmaNome={nomeDaTurma(turma)} />
                  <AvisarBoletimTurma turmaId={turma.id} />
                  <div className="rounded-xl bg-white p-4 text-justify text-xs text-neutral-500 shadow-sm">
                    <p className="font-bold text-[#1e3a5f]">Como os pais recebem</p>
                    <p className="mt-1">Todo aviso aparece no Portal dos Pais ({"itagame.itatecnologiaeducacional.tech/pais"}), com confirmação de leitura.</p>
                    <p className="mt-1">
                      {whatsappAutomaticoLigado()
                        ? "O WhatsApp sai sozinho pelo número oficial da escola."
                        : "No WhatsApp, por enquanto, você manda em 1 clique pela tela Avisos no WhatsApp (abre a conversa já escrita). O envio automático liga quando o número oficial da escola estiver aprovado na Meta."}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
