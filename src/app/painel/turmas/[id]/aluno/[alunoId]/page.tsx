import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { filtroTurmas } from "@/lib/turmasColaborador";
import { turmaComCodigos } from "@/lib/dadosAluno";
import GerarPinCliente from "../../GerarPinCliente";
import AcoesPerfilCliente from "./AcoesPerfilCliente";

// Perfil do aluno no estilo da plataforma ITA (10/12/2026).

const XP_POR_NIVEL = 200;
const TITULOS = ["Aprendiz", "Explorador", "Construtor", "Inventor", "Mestre", "Lenda"];

function iniciais(nome: string) {
  const p = nome.trim().split(/\s+/);
  return ((p[0]?.[0] ?? "") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
}

export default async function PaginaPerfilAluno({ params }: { params: Promise<{ id: string; alunoId: string }> }) {
  const { id, alunoId } = await params;
  const { sessao, turma, codigoNaSala } = await turmaComCodigos(id);
  const aluno = turma.alunos.find((a) => a.id === alunoId);
  if (!aluno) notFound();

  const [xpSoma, presencas, caboGuerra, salas, provas, outrasTurmas] = await Promise.all([
    prisma.xpTransacao.aggregate({ where: { alunoId }, _sum: { quantidade: true } }),
    prisma.presenca.findMany({ where: { alunoId }, orderBy: { data: "desc" }, select: { data: true, status: true } }),
    prisma.participanteCaboGuerra.aggregate({ where: { alunoId }, _sum: { pontuacao: true }, _count: { _all: true } }),
    prisma.participanteSala.aggregate({ where: { alunoId }, _sum: { pontuacao: true }, _count: { _all: true } }),
    prisma.participanteProva.findMany({
      where: { alunoId },
      orderBy: { entrouEm: "desc" },
      select: { id: true, entregueEm: true, entrouEm: true, prova: { select: { codigo: true, titulo: true } } },
    }),
    prisma.turma.findMany({
      where: { professorId: sessao.userId, ...filtroTurmas(sessao), id: { not: turma.id } },
      orderBy: { nome: "asc" },
      select: { id: true, nome: true, serie: true },
    }),
  ]);

  const xp = xpSoma._sum.quantidade ?? 0;
  const nivel = Math.floor(xp / XP_POR_NIVEL) + 1;
  const titulo = TITULOS[Math.min(nivel - 1, TITULOS.length - 1)];
  const faltaProximo = XP_POR_NIVEL - (xp % XP_POR_NIVEL);
  const progresso = ((xp % XP_POR_NIVEL) / XP_POR_NIVEL) * 100;

  const cont = { presente: 0, falta: 0, justificada: 0 };
  for (const p of presencas) cont[p.status]++;
  const totalChamadas = presencas.length;
  const freq = totalChamadas ? Math.round(((cont.presente + cont.justificada) / totalChamadas) * 100) : null;

  const pontos = (caboGuerra._sum.pontuacao ?? 0) + (salas._sum.pontuacao ?? 0);
  const jogos = caboGuerra._count._all + salas._count._all;
  const codigo = codigoNaSala.get(aluno.id) ?? null;

  return (
    <main className="px-4 pb-12 pt-6 sm:px-8 lg:pt-8">
      <div className="mx-auto max-w-6xl">
        <Link href={`/painel/turmas/${turma.id}`} className="text-sm font-semibold text-[#1e3a5f] hover:underline">← {turma.nome}</Link>

        {/* Cabeçalho */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-6 rounded-2xl bg-white p-6 shadow-md ring-1 ring-black/5">
          <div className="flex min-w-0 items-center gap-5">
            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full border-4 border-[#f5d9a8] bg-[#eef2f8] text-3xl font-extrabold text-[#1e3a5f]">
              {iniciais(aluno.nome)}
            </div>
            <div className="min-w-0">
              <h1 className="text-2xl font-extrabold uppercase leading-tight text-[#1e3a5f] sm:text-3xl">{aluno.nome}</h1>
              <p className="mt-1 font-mono text-lg font-bold text-[#f5a623]">{codigo ?? "sem código na Sala"}</p>
              <p className="text-sm uppercase text-neutral-500">{turma.nome} • {turma.serie}</p>
            </div>
          </div>
          <AcoesPerfilCliente turmaId={turma.id} alunoId={aluno.id} nome={aluno.nome} outrasTurmas={outrasTurmas} />
        </div>

        {/* Cartões */}
        <div className="mt-6 grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">
            <p className="font-bold text-[#1e3a5f]">📅 Frequência</p>
            {totalChamadas === 0 ? (
              <p className="mt-3 text-sm text-neutral-400">Sem registros</p>
            ) : (
              <>
                <p className={`mt-3 text-3xl font-extrabold ${freq! >= 75 ? "text-[#16a34a]" : "text-[#dc2626]"}`}>{freq}%</p>
                <p className="mt-1 text-sm text-neutral-500">
                  <span className="text-[#16a34a]">{cont.presente} presenças</span> · <span className="text-[#dc2626]">{cont.falta} faltas</span> · <span className="text-[#a16207]">{cont.justificada} justificadas</span>
                </p>
                <p className="mt-2 text-xs text-neutral-400">Última chamada: {presencas[0].data.toLocaleDateString("pt-BR", { timeZone: "UTC" })}</p>
              </>
            )}
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">
            <div className="flex items-center justify-between">
              <p className="font-bold text-[#1e3a5f]">🎮 ItaGame</p>
              <span className="rounded-full bg-[#f0f4f8] px-3 py-1 text-xs font-bold text-[#1e3a5f]">Nível {nivel}</span>
            </div>
            <p className="mt-3 text-3xl font-extrabold text-[#f5a623]">{xp} XP</p>
            <p className="mt-1 text-sm text-neutral-600">{titulo}</p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-neutral-200">
              <div className="h-full rounded-full bg-[#f5a623]" style={{ width: `${progresso}%` }} />
            </div>
            <p className="mt-1 text-xs text-neutral-400">{faltaProximo} XP para o próximo nível</p>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">
            <p className="font-bold text-[#1e3a5f]">🏆 Jogos ao vivo</p>
            {jogos === 0 ? (
              <p className="mt-3 text-sm text-neutral-400">Ainda não jogou</p>
            ) : (
              <>
                <p className="mt-3 text-3xl font-extrabold text-[#1e3a5f]">{pontos} pts</p>
                <p className="mt-1 text-sm text-neutral-500">em {jogos} {jogos === 1 ? "jogo" : "jogos"}</p>
              </>
            )}
            <div className="mt-4 border-t border-neutral-100 pt-3">
              <p className="mb-1 text-xs font-bold text-neutral-500">PIN das Trilhas</p>
              <GerarPinCliente turmaId={turma.id} alunoId={aluno.id} temPin={aluno.pinHash !== null} pinAtual={aluno.pinTexto} />
            </div>
          </div>
        </div>

        {/* Avaliações */}
        <div className="mt-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">
          <p className="font-bold text-[#1e3a5f]">📝 Histórico de Avaliações</p>
          {provas.length === 0 ? (
            <p className="mt-3 text-sm text-neutral-400">Nenhuma avaliação registrada</p>
          ) : (
            <ul className="mt-3 divide-y divide-neutral-100">
              {provas.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                  <Link href={`/painel/spaece/prova/${p.prova.codigo}`} className="font-medium text-[#1e3a5f] hover:underline">{p.prova.titulo}</Link>
                  <span className="text-xs text-neutral-500">
                    {p.entrouEm.toLocaleDateString("pt-BR")} · {p.entregueEm ? "entregue" : "não entregou"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </main>
  );
}
