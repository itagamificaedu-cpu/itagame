import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirAssinaturaAtiva } from "@/lib/acessoDados";
import { prisma } from "@/lib/prisma";
import { turmaOculta } from "@/lib/turmasColaborador";
import FormularioAdicionarAluno from "./FormularioAdicionarAluno";
import FormularioImportarAlunosXls from "./FormularioImportarAlunosXls";
import FormularioColarAlunos from "./FormularioColarAlunos";
import GerarPinsTurmaCliente from "./GerarPinsTurmaCliente";
import CopiarLinkTrilhaCliente from "./CopiarLinkTrilhaCliente";
import BotaoEnviarSala from "./BotaoEnviarSala";
import GradeAlunosCliente, { type AlunoCartao } from "./GradeAlunosCliente";
import { situacaoNaSala } from "@/lib/integracaoSala";

// Tela da turma no estilo da plataforma ITA (10/12/2026):
// cabeçalho, abas Alunos / Frequência / Desempenho / Avaliações e cartões de alunos.

const ABAS = [
  { id: "alunos", rotulo: "👥 Alunos" },
  { id: "frequencia", rotulo: "📅 Frequência" },
  { id: "desempenho", rotulo: "📊 Desempenho" },
  { id: "avaliacoes", rotulo: "📝 Avaliações" },
] as const;
type Aba = (typeof ABAS)[number]["id"];

export default async function PaginaDetalheTurma({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ aba?: string }>;
}) {
  const { id } = await params;
  const { aba: abaParam } = await searchParams;
  const aba: Aba = ABAS.some((a) => a.id === abaParam) ? (abaParam as Aba) : "alunos";
  const sessao = await exigirAssinaturaAtiva();

  const turma = await prisma.turma.findUnique({
    where: { id },
    include: { alunos: { orderBy: { nome: "asc" } } },
  });
  if (!turma || turma.professorId !== sessao.userId || turmaOculta(sessao, turma)) notFound();

  const alunoIds = turma.alunos.map((a) => a.id);
  const [pontosCaboGuerra, pontosSalas, xps, presencas, provas] = await Promise.all([
    prisma.participanteCaboGuerra.groupBy({ by: ["alunoId"], where: { alunoId: { in: alunoIds } }, _sum: { pontuacao: true }, _count: { _all: true } }),
    prisma.participanteSala.groupBy({ by: ["alunoId"], where: { alunoId: { in: alunoIds } }, _sum: { pontuacao: true }, _count: { _all: true } }),
    prisma.xpTransacao.groupBy({ by: ["alunoId"], where: { alunoId: { in: alunoIds } }, _sum: { quantidade: true } }),
    prisma.presenca.groupBy({ by: ["alunoId", "status"], where: { turmaId: turma.id }, _count: { _all: true } }),
    prisma.provaCronometrada.findMany({
      where: { turmaId: turma.id },
      orderBy: { criadaEm: "desc" },
      select: { id: true, codigo: true, titulo: true, status: true, criadaEm: true, _count: { select: { participantes: true } } },
    }),
  ]);

  const pontuacao = new Map<string, { pontos: number; jogos: number }>();
  for (const l of [...pontosCaboGuerra, ...pontosSalas]) {
    if (!l.alunoId) continue;
    const at = pontuacao.get(l.alunoId) ?? { pontos: 0, jogos: 0 };
    at.pontos += l._sum.pontuacao ?? 0;
    at.jogos += l._count._all;
    pontuacao.set(l.alunoId, at);
  }
  const xpPorAluno = new Map(xps.map((x) => [x.alunoId, x._sum.quantidade ?? 0]));
  const freqPorAluno = new Map<string, { presente: number; falta: number; justificada: number }>();
  for (const p of presencas) {
    const at = freqPorAluno.get(p.alunoId) ?? { presente: 0, falta: 0, justificada: 0 };
    at[p.status] += p._count._all;
    freqPorAluno.set(p.alunoId, at);
  }
  const pct = (f?: { presente: number; falta: number; justificada: number }) => {
    if (!f) return null;
    const total = f.presente + f.falta + f.justificada;
    return total ? Math.round(((f.presente + f.justificada) / total) * 100) : null;
  };

  // Cadastro único com a Sala Alunos Conectados: código de cada aluno lá.
  const sala = sessao.colaborador ? null : await situacaoNaSala(turma.id);
  const codigoNaSala = new Map<string, string>();
  if (sala?.ligada) for (const a of sala.alunos) if (a.itagame_aluno_id) codigoNaSala.set(a.itagame_aluno_id, a.codigo);
  const semVinculo = sala?.ligada ? turma.alunos.filter((a) => !codigoNaSala.has(a.id)).length : 0;

  const cartoes: AlunoCartao[] = turma.alunos.map((a) => ({
    id: a.id,
    nome: a.nome,
    foto: a.foto,
    codigoSala: codigoNaSala.get(a.id) ?? null,
    temPin: a.pinHash !== null,
    pinAtual: a.pinTexto,
    pontos: pontuacao.get(a.id)?.pontos ?? 0,
    jogos: pontuacao.get(a.id)?.jogos ?? 0,
    xp: xpPorAluno.get(a.id) ?? 0,
    frequencia: pct(freqPorAluno.get(a.id)),
  }));

  const painelNovoAluno = (
    <div className="space-y-5">
      <div>
        <p className="font-bold text-[#1e3a5f]">Adicionar um aluno</p>
        <div className="mt-3"><FormularioAdicionarAluno turmaId={turma.id} /></div>
      </div>
      {sessao.papel === "ita_owner" && (
        <div className="border-t border-neutral-100 pt-4">
          <p className="font-bold text-[#1e3a5f]">📋 Colar lista de nomes</p>
          <p className="mt-1 text-xs text-neutral-500">Copie os nomes do Word ou da planilha e cole aqui. Quem já está na turma não é repetido.</p>
          <div className="mt-3"><FormularioColarAlunos turmaId={turma.id} /></div>
        </div>
      )}
      <div className="border-t border-neutral-100 pt-4">
        <p className="font-bold text-[#1e3a5f]">📄 Importar planilha</p>
        <p className="mt-1 text-xs text-neutral-500">Arquivo .xlsx com um nome de aluno por linha, numa coluna só.</p>
        <div className="mt-3"><FormularioImportarAlunosXls turmaId={turma.id} /></div>
      </div>
    </div>
  );
  const painelPins = (
    <div>
      <p className="font-bold text-[#1e3a5f]">🔑 PINs dos alunos</p>
      <p className="mt-1 text-xs text-neutral-500">O PIN de 4 dígitos é usado junto com o código da turma para entrar nas Trilhas. Para ver ou trocar o PIN de um aluno, clique em Ver perfil no cartão dele.</p>
      <GerarPinsTurmaCliente turmaId={turma.id} semPin={turma.alunos.filter((a) => a.pinHash === null).length} />
    </div>
  );

  return (
    <main className="px-4 pb-12 pt-6 sm:px-8 lg:pt-8">
      <div className="mx-auto max-w-6xl">
        <Link href="/painel/turmas" className="text-sm font-semibold text-[#1e3a5f] hover:underline">← Turmas e Alunos</Link>

        {/* Cabeçalho */}
        <div className="mt-3 overflow-hidden rounded-2xl bg-white shadow-md ring-1 ring-black/5">
          <div className="h-2.5 bg-gradient-to-r from-[#1e3a5f] to-[#f5a623]" />
          <div className="flex flex-wrap items-center justify-between gap-4 p-6">
            <div className="min-w-0">
              <h1 className="text-2xl font-extrabold uppercase text-[#1e3a5f] sm:text-3xl">{turma.nome}</h1>
              <p className="mt-1 text-sm uppercase text-neutral-500">{turma.serie} • {turma.criadaEm.getFullYear()}</p>
            </div>
            <div className="rounded-2xl bg-[#1e3a5f] px-6 py-3 text-center text-white">
              <p className="text-3xl font-extrabold leading-none">{turma.alunos.length}</p>
              <p className="text-xs text-white/70">Alunos</p>
            </div>
          </div>
        </div>

        {/* Trilhas e Sala */}
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border-l-4 border-[#1e3a5f] bg-white p-5 shadow-sm">
            <p className="text-sm font-bold text-[#1e3a5f]">🧭 Código das Trilhas</p>
            <p className="mt-1 text-2xl font-extrabold tracking-widest text-[#1e3a5f]">{turma.codigoAcesso ?? "—"}</p>
            <p className="mt-1 text-xs text-neutral-500">O aluno entra com este código, o nome dele e o PIN.</p>
            <CopiarLinkTrilhaCliente />
          </div>
          {sala && (
            <div className="rounded-2xl border-l-4 border-[#f5a623] bg-white p-5 shadow-sm">
              <p className="text-sm font-bold text-[#1e3a5f]">🚀 Sala Alunos Conectados</p>
              {sala.ligada ? (
                <>
                  <p className="mt-1 text-sm text-neutral-600">
                    Ligada à turma <b>{sala.turma.nome}</b> · código <b className="tracking-wider text-[#1e3a5f]">{sala.turma.codigo}</b>
                  </p>
                  <p className="text-xs text-neutral-500">{turma.alunos.length - semVinculo} de {turma.alunos.length} alunos ligados</p>
                  {semVinculo > 0 && (
                    <p className="mt-1 text-xs text-amber-700">{semVinculo} aluno(s) com nome diferente na Sala não são enviados sozinhos, para não duplicar.</p>
                  )}
                </>
              ) : (
                <p className="mt-1 text-sm text-neutral-600">{sala.erro ?? "Esta turma ainda não está na Sala."}</p>
              )}
              <BotaoEnviarSala turmaId={turma.id} ligada={sala.ligada} />
            </div>
          )}
        </div>

        {/* Abas */}
        <nav className="mt-6 flex gap-1 overflow-x-auto border-b border-neutral-200">
          {ABAS.map((a) => (
            <Link key={a.id} href={`/painel/turmas/${turma.id}?aba=${a.id}`} scroll={false}
              className={`whitespace-nowrap border-b-[3px] px-5 py-3 text-sm font-bold ${aba === a.id ? "border-[#f5a623] text-[#1e3a5f]" : "border-transparent text-neutral-500 hover:text-[#1e3a5f]"}`}>
              {a.rotulo}
            </Link>
          ))}
        </nav>

        <div className="mt-6">
          {aba === "alunos" && (
            <GradeAlunosCliente turmaId={turma.id} turmaNome={turma.nome} alunos={cartoes} painelNovoAluno={painelNovoAluno} painelPins={painelPins} />
          )}

          {aba === "frequencia" && (
            <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 p-5">
                <p className="font-bold text-[#1e3a5f]">Frequência de cada aluno (todas as chamadas)</p>
                <Link href={`/painel/presenca?turma=${turma.id}`} className="rounded-xl bg-[#1e3a5f] px-4 py-2 text-sm font-bold text-white">📋 Fazer chamada</Link>
              </div>
              <table className="w-full text-sm">
                <thead className="bg-[#f8fafc] text-left text-xs uppercase text-neutral-500">
                  <tr><th className="px-5 py-3">Aluno</th><th className="px-3 py-3 text-center">P</th><th className="px-3 py-3 text-center">F</th><th className="px-3 py-3 text-center">J</th><th className="px-5 py-3 text-right">%</th></tr>
                </thead>
                <tbody>
                  {turma.alunos.map((a) => {
                    const f = freqPorAluno.get(a.id);
                    const p = pct(f);
                    return (
                      <tr key={a.id} className="border-t border-neutral-100">
                        <td className="px-5 py-2.5 font-medium text-neutral-800">{a.nome}</td>
                        <td className="px-3 py-2.5 text-center text-[#16a34a]">{f?.presente ?? 0}</td>
                        <td className="px-3 py-2.5 text-center text-[#dc2626]">{f?.falta ?? 0}</td>
                        <td className="px-3 py-2.5 text-center text-[#a16207]">{f?.justificada ?? 0}</td>
                        <td className={`px-5 py-2.5 text-right font-extrabold ${p === null ? "text-neutral-300" : p >= 75 ? "text-[#16a34a]" : "text-[#dc2626]"}`}>{p === null ? "—" : `${p}%`}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {presencas.length === 0 && <p className="p-5 text-sm text-neutral-500">Nenhuma chamada feita ainda nesta turma.</p>}
            </div>
          )}

          {aba === "desempenho" && (
            <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5">
              <p className="border-b border-neutral-100 p-5 font-bold text-[#1e3a5f]">Ranking da turma (XP das trilhas + pontos nos jogos ao vivo)</p>
              <table className="w-full text-sm">
                <thead className="bg-[#f8fafc] text-left text-xs uppercase text-neutral-500">
                  <tr><th className="px-5 py-3">#</th><th className="px-3 py-3">Aluno</th><th className="px-3 py-3 text-right">XP trilhas</th><th className="px-3 py-3 text-right">Pontos jogos</th><th className="px-5 py-3 text-right">Jogos</th></tr>
                </thead>
                <tbody>
                  {[...cartoes].sort((x, y) => y.xp + y.pontos - (x.xp + x.pontos)).map((a, i) => (
                    <tr key={a.id} className="border-t border-neutral-100">
                      <td className="px-5 py-2.5 font-extrabold text-[#f5a623]">{i + 1}º</td>
                      <td className="px-3 py-2.5 font-medium text-neutral-800">{a.nome}</td>
                      <td className="px-3 py-2.5 text-right font-bold text-[#1e3a5f]">{a.xp}</td>
                      <td className="px-3 py-2.5 text-right font-bold text-[#1e3a5f]">{a.pontos}</td>
                      <td className="px-5 py-2.5 text-right text-neutral-500">{a.jogos}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {aba === "avaliacoes" && (
            <div className="space-y-3">
              {provas.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-8 text-center text-sm text-neutral-500">
                  Nenhuma prova cronometrada aplicada nesta turma ainda.{" "}
                  <Link href="/painel/spaece" className="font-bold text-[#1e3a5f] underline">Criar no SPAECE</Link>
                </div>
              ) : provas.map((p) => (
                <Link key={p.id} href={`/painel/spaece/prova/${p.codigo}`}
                  className="flex items-center justify-between gap-4 rounded-2xl border-l-4 border-[#1e3a5f] bg-white p-5 shadow-sm hover:shadow-md">
                  <div className="min-w-0">
                    <p className="truncate font-bold text-[#1e3a5f]">{p.titulo}</p>
                    <p className="text-xs text-neutral-500">{p.criadaEm.toLocaleDateString("pt-BR")} · {p._count.participantes} aluno(s) fizeram</p>
                  </div>
                  <span className="rounded-full bg-[#f0f4f8] px-3 py-1 text-xs font-bold text-[#1e3a5f]">{p.status}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
