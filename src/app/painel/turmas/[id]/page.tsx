import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirAssinaturaAtiva } from "@/lib/acessoDados";
import { prisma } from "@/lib/prisma";
import { turmaOculta } from "@/lib/turmasColaborador";
import { excluirTurma, removerAluno } from "@/app/actions/turmas";
import FormularioAdicionarAluno from "./FormularioAdicionarAluno";
import FormularioImportarAlunosXls from "./FormularioImportarAlunosXls";
import FormularioColarAlunos from "./FormularioColarAlunos";
import GerarPinCliente from "./GerarPinCliente";
import GerarPinsTurmaCliente from "./GerarPinsTurmaCliente";
import CopiarLinkTrilhaCliente from "./CopiarLinkTrilhaCliente";
import BotaoEnviarSala from "./BotaoEnviarSala";
import { situacaoNaSala } from "@/lib/integracaoSala";

export default async function PaginaDetalheTurma({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const sessao = await exigirAssinaturaAtiva();

  const turma = await prisma.turma.findUnique({
    where: { id },
    include: { alunos: { orderBy: { nome: "asc" } } },
  });

  if (!turma || turma.professorId !== sessao.userId || turmaOculta(sessao, turma)) {
    notFound();
  }

  // Pontuação acumulada por aluno em jogos ao vivo (Cabo de Guerra + Salas ao
  // Vivo) — só existe pra quem entrou pelo nome da turma + PIN, não pra quem
  // digitou apelido avulso. Ver comentário em ParticipanteCaboGuerra.alunoId.
  const alunoIds = turma.alunos.map((a) => a.id);
  const [pontosCaboGuerra, pontosSalas] = await Promise.all([
    prisma.participanteCaboGuerra.groupBy({
      by: ["alunoId"],
      where: { alunoId: { in: alunoIds } },
      _sum: { pontuacao: true },
      _count: { _all: true },
    }),
    prisma.participanteSala.groupBy({
      by: ["alunoId"],
      where: { alunoId: { in: alunoIds } },
      _sum: { pontuacao: true },
      _count: { _all: true },
    }),
  ]);

  const pontuacaoPorAluno = new Map<string, { pontos: number; jogos: number }>();
  for (const linha of [...pontosCaboGuerra, ...pontosSalas]) {
    if (!linha.alunoId) continue;
    const atual = pontuacaoPorAluno.get(linha.alunoId) ?? { pontos: 0, jogos: 0 };
    atual.pontos += linha._sum.pontuacao ?? 0;
    atual.jogos += linha._count._all;
    pontuacaoPorAluno.set(linha.alunoId, atual);
  }

  // Cadastro único com a Sala Alunos Conectados (etapa 3): código de cada aluno lá.
  const sala = sessao.colaborador ? null : await situacaoNaSala(turma.id);
  const codigoNaSala = new Map<string, string>();
  if (sala?.ligada) for (const a of sala.alunos) if (a.itagame_aluno_id) codigoNaSala.set(a.itagame_aluno_id, a.codigo);
  const semVinculo = sala?.ligada ? turma.alunos.filter((a) => !codigoNaSala.has(a.id)).length : 0;

  return (
    <main className="min-h-screen bg-[#f0f4f8] px-6 py-10">
      <div className="mx-auto max-w-2xl">
        <Link href="/painel/turmas" className="text-sm font-semibold text-[#1e3a5f]">
          ← Minhas turmas
        </Link>

        <div className="mt-4 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-neutral-900">{turma.nome}</h1>
            <p className="mt-1 text-sm text-neutral-500">
              {turma.serie} · {turma.alunos.length}{" "}
              {turma.alunos.length === 1 ? "aluno" : "alunos"}
            </p>
          </div>
          {sessao.colaborador?.acessoRestrito !== "enfermagem" && (
            <form action={excluirTurma.bind(null, turma.id)}>
              <button
                type="submit"
                className="whitespace-nowrap rounded-lg border border-red-200 px-4 py-2 text-sm font-bold text-red-600 hover:bg-red-50"
              >
                Excluir turma
              </button>
            </form>
          )}
        </div>

        <div className="mt-8 rounded-2xl border border-[#1e3a5f]/20 bg-[#1e3a5f]/5 p-6">
          <p className="font-bold text-neutral-900">🧭 Acesso às Trilhas</p>
          <p className="mt-1 text-sm text-neutral-600">
            Pra entrar nas trilhas dessa turma, o aluno usa este código junto com o nome dele e o
            PIN de 4 dígitos (gere um pra cada aluno na lista abaixo).
          </p>
          <p className="mt-3 text-2xl font-extrabold tracking-widest text-[#1e3a5f]">
            {turma.codigoAcesso ?? "—"}
          </p>
          <CopiarLinkTrilhaCliente />
        </div>

        {sala && (
          <div className="mt-6 rounded-2xl border-l-4 border-[#f5a623] bg-white p-6 shadow-sm">
            <p className="font-bold text-neutral-900">🚀 Sala Alunos Conectados</p>
            {sala.ligada ? (
              <>
                <p className="mt-1 text-sm text-neutral-600">
                  Esta turma está ligada à turma <b>{sala.turma.nome}</b>
                  {sala.turma.escola ? ` (${sala.turma.escola})` : ""} na Sala. Aluno cadastrado aqui aparece lá sozinho,
                  com o código de entrada.
                </p>
                <p className="mt-2 text-sm text-neutral-600">
                  Código da turma na Sala: <b className="tracking-wider text-[#1e3a5f]">{sala.turma.codigo}</b> ·{" "}
                  {turma.alunos.length - semVinculo} de {turma.alunos.length} alunos ligados
                </p>
                {semVinculo > 0 && (
                  <p className="mt-1 text-xs text-amber-700">
                    {semVinculo} aluno(s) daqui não foram ligados porque o nome está diferente na Sala. Eles não são enviados sozinhos, para não duplicar quem já existe lá.
                  </p>
                )}
              </>
            ) : (
              <p className="mt-1 text-sm text-neutral-600">
                {sala.erro ?? "Esta turma ainda não está na Sala. Envie para os alunos poderem jogar lá com o próprio código."}
              </p>
            )}
            <BotaoEnviarSala turmaId={turma.id} ligada={sala.ligada} />
          </div>
        )}

        <div className="mt-6 rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
          <p className="font-bold text-neutral-900">Adicionar aluno</p>
          <div className="mt-3">
            <FormularioAdicionarAluno turmaId={turma.id} />
          </div>

          {sessao.papel === "ita_owner" && (
            <>
              <p className="mt-5 border-t border-neutral-100 pt-4 font-bold text-neutral-900">
                📋 Colar lista de nomes
              </p>
              <p className="mt-1 text-xs text-neutral-500">
                Copie os nomes do Word ou da planilha e cole aqui, sem precisar montar arquivo. Quem já está na turma não
                é repetido.
              </p>
              <div className="mt-3">
                <FormularioColarAlunos turmaId={turma.id} />
              </div>
            </>
          )}

          <p className="mt-5 border-t border-neutral-100 pt-4 font-bold text-neutral-900">
            Ou importar vários de uma vez
          </p>
          <p className="mt-1 text-xs text-neutral-500">
            Planilha .xlsx com um nome de aluno por linha, numa coluna só (pode ter ou não uma
            linha de cabeçalho tipo &quot;Nome&quot;).
          </p>
          <div className="mt-3">
            <FormularioImportarAlunosXls turmaId={turma.id} />
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
          <p className="font-bold text-neutral-900">Lista de alunos</p>
          <GerarPinsTurmaCliente turmaId={turma.id} semPin={turma.alunos.filter((a) => a.pinHash === null).length} />

          {turma.alunos.length === 0 ? (
            <p className="mt-4 text-sm text-neutral-500">Nenhum aluno cadastrado ainda.</p>
          ) : (
            <ul className="mt-4 space-y-2">
              {turma.alunos.map((aluno) => {
                const pontuacao = pontuacaoPorAluno.get(aluno.id);
                return (
                <li
                  key={aluno.id}
                  className="flex items-center justify-between rounded-lg border border-neutral-200 px-4 py-2"
                >
                  <div className="min-w-0">
                    <span className="text-sm font-medium text-neutral-800">{aluno.nome}</span>
                    {codigoNaSala.has(aluno.id) && (
                      <span className="ml-2 rounded bg-[#1e3a5f]/10 px-1.5 py-0.5 font-mono text-[11px] text-[#1e3a5f]">
                        Sala: {codigoNaSala.get(aluno.id)}
                      </span>
                    )}
                    {pontuacao && (
                      <p className="text-xs text-neutral-400">
                        🏆 {pontuacao.pontos} pts em {pontuacao.jogos}{" "}
                        {pontuacao.jogos === 1 ? "jogo" : "jogos"}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <GerarPinCliente
                      turmaId={turma.id}
                      alunoId={aluno.id}
                      temPin={aluno.pinHash !== null}
                      pinAtual={aluno.pinTexto}
                    />
                    <form action={removerAluno.bind(null, turma.id, aluno.id)}>
                      <button
                        type="submit"
                        className="text-xs font-semibold text-red-500 hover:text-red-700"
                      >
                        Remover
                      </button>
                    </form>
                  </div>
                </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </main>
  );
}
