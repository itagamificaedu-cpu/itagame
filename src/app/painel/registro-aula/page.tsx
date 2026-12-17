import Link from "next/link";
import { exigirAssinaturaAtiva } from "@/lib/acessoDados";
import { prisma } from "@/lib/prisma";
import { hojeFortaleza, paraData, diaDe, dataPorExtenso } from "@/lib/datasPresenca";
import { cortarObservacao, nomeDaTurma } from "@/lib/registroAula";
import RegistroCliente from "./RegistroCliente";
import { BotaoDesfazerRegistro } from "./BotoesRegistro";

// Registro da aula (17/12/2026): monta o conteúdo, o subconteúdo e a
// observação de cada aula para o professor colar no Diário Online da SEDUC.

export default async function PaginaRegistroAula({
  searchParams,
}: {
  searchParams: Promise<{ plano?: string; data?: string }>;
}) {
  const sessao = await exigirAssinaturaAtiva();
  const { plano: planoParam, data: dataParam } = await searchParams;
  const hoje = hojeFortaleza();
  const dia = dataParam && /^\d{4}-\d{2}-\d{2}$/.test(dataParam) ? dataParam : hoje;

  if (sessao.colaborador) {
    return (
      <main className="px-6 py-10">
        <p className="text-neutral-600">Este acesso não faz registro de aula.</p>
      </main>
    );
  }

  const planos = await prisma.planoAula.findMany({
    where: { professorId: sessao.userId },
    orderBy: { nome: "asc" },
    select: { id: true, nome: true, disciplina: true, turmaIds: true, _count: { select: { itens: true } } },
  });
  const plano = planos.find((p) => p.id === planoParam) ?? planos[0] ?? null;

  const cabecalho = (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-2xl font-extrabold text-[#1e3a5f]">Registro da aula</h1>
        <p className="max-w-2xl text-justify text-sm text-neutral-500">
          O ItaGame prepara o conteúdo, o subconteúdo e a observação da aula. Você copia e cola no Diário Online, que
          continua sendo o registro oficial.
        </p>
      </div>
      <Link
        href="/painel/registro-aula/plano"
        className="rounded-lg bg-[#f5a623] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:brightness-105"
      >
        ➕ Novo plano de aulas
      </Link>
    </div>
  );

  if (!plano) {
    return (
      <main className="px-4 pb-12 pt-6 sm:px-8 lg:pt-8">
        <div className="mx-auto max-w-5xl">
          {cabecalho}
          <div className="mt-6 rounded-xl border border-dashed border-neutral-300 bg-white p-10 text-center">
            <p className="text-4xl">📒</p>
            <p className="mt-3 font-bold text-[#1e3a5f]">Comece cadastrando o seu plano de aulas</p>
            <p className="mx-auto mt-2 max-w-lg text-justify text-sm text-neutral-500">
              Copie do Excel as linhas do seu plano anual (conteúdo, subconteúdo e descrição) e cole aqui uma vez só. A
              partir daí, cada dia o ItaGame sugere a próxima aula e deixa o texto pronto para o Diário.
            </p>
            <Link
              href="/painel/registro-aula/plano"
              className="mt-5 inline-block rounded-lg bg-[#1e3a5f] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#162d4a]"
            >
              Cadastrar plano de aulas
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const [itens, registros, registroDoDia, turmas, faltas] = await Promise.all([
    prisma.planoAulaItem.findMany({
      where: { planoId: plano.id },
      orderBy: { ordem: "asc" },
      select: { id: true, ordem: true, periodo: true, conteudo: true, subconteudo: true, descricao: true },
    }),
    prisma.registroAula.findMany({
      where: { planoId: plano.id },
      orderBy: { data: "desc" },
      take: 12,
      select: { id: true, data: true, subconteudo: true, item: { select: { ordem: true } } },
    }),
    prisma.registroAula.findUnique({ where: { planoId_data: { planoId: plano.id, data: paraData(dia) } } }),
    prisma.turma.findMany({ where: { id: { in: plano.turmaIds }, professorId: sessao.userId }, orderBy: { nome: "asc" }, select: { id: true, nome: true, serie: true } }),
    prisma.presenca.findMany({
      where: { turmaId: { in: plano.turmaIds }, data: paraData(dia), status: "falta" },
      orderBy: { aluno: { nome: "asc" } },
      select: { turmaId: true, aluno: { select: { nome: true } } },
    }),
  ]);

  // Próxima aula: a do registro deste dia; senão, a seguinte à última lançada antes dele.
  const anterior = registros.find((r) => diaDe(r.data) < dia && r.item);
  const ordemSugerida = registroDoDia?.itemId
    ? itens.find((i) => i.id === registroDoDia.itemId)?.ordem
    : anterior?.item
      ? anterior.item.ordem + 1
      : 1;
  const sugerido = itens.find((i) => i.ordem === ordemSugerida) ?? itens[itens.length - 1] ?? null;

  const faltasPorTurma = turmas.map((t) => ({
    nome: nomeDaTurma(t),
    alunos: faltas.filter((f) => f.turmaId === t.id).map((f) => f.aluno.nome),
  }));

  return (
    <main className="px-4 pb-12 pt-6 sm:px-8 lg:pt-8">
      <div className="mx-auto max-w-5xl">
        {cabecalho}

        <form className="mt-6 flex flex-wrap items-end gap-3 rounded-xl bg-white p-4 shadow-sm">
          <label className="min-w-[220px] flex-1 text-sm font-semibold text-[#1e3a5f]">
            Plano de aulas
            <select name="plano" defaultValue={plano.id} className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm text-neutral-900">
              {planos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome} ({p._count.itens} aulas)
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-semibold text-[#1e3a5f]">
            Dia da aula
            <input type="date" name="data" defaultValue={dia} className="mt-1 block rounded-lg border border-neutral-300 px-3 py-2 text-sm text-neutral-900" />
          </label>
          <button className="rounded-lg bg-[#1e3a5f] px-5 py-2 text-sm font-bold text-white hover:bg-[#162d4a]">Abrir</button>
          <Link href={`/painel/registro-aula/plano?id=${plano.id}`} className="px-2 py-2 text-sm font-semibold text-[#1e3a5f] underline">
            Editar plano
          </Link>
        </form>

        <p className="mt-6 font-bold text-[#1e3a5f]">
          {plano.disciplina} · {dataPorExtenso(dia)}
        </p>
        <p className="text-sm text-neutral-500">Turmas: {turmas.map(nomeDaTurma).join(", ") || "nenhuma"}</p>

        {sugerido ? (
          <RegistroCliente
            key={`${plano.id}-${dia}`}
            planoId={plano.id}
            dia={dia}
            itens={itens}
            itemInicial={sugerido.id}
            jaLancado={
              registroDoDia
                ? { conteudo: registroDoDia.conteudo, subconteudo: registroDoDia.subconteudo, observacao: registroDoDia.observacao }
                : null
            }
            observacaoInicial={registroDoDia?.observacao ?? cortarObservacao(sugerido.descricao)}
            faltasPorTurma={faltasPorTurma}
          />
        ) : (
          <p className="mt-4 rounded-xl bg-white p-6 text-sm text-neutral-500 shadow-sm">Este plano está sem aulas. Edite o plano e cole as linhas.</p>
        )}

        {registros.length > 0 && (
          <section className="mt-6 rounded-xl bg-white p-6 shadow-sm">
            <h2 className="font-bold text-[#1e3a5f]">Últimas aulas marcadas como lançadas</h2>
            <table className="mt-3 w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-neutral-500">
                  <th className="py-2">Dia</th>
                  <th>Aula do plano</th>
                  <th>Subconteúdo</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {registros.map((r) => {
                  const d = diaDe(r.data);
                  return (
                    <tr key={r.id} className="border-t border-neutral-100">
                      <td className="py-2">
                        <Link href={`/painel/registro-aula?plano=${plano.id}&data=${d}`} className="font-semibold text-[#1e3a5f] hover:underline">
                          {d.split("-").reverse().join("/")}
                        </Link>
                      </td>
                      <td>{r.item ? `${r.item.ordem}ª` : "-"}</td>
                      <td className="text-neutral-700">{r.subconteudo}</td>
                      <td className="text-right">
                        <BotaoDesfazerRegistro id={r.id} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        )}
      </div>
    </main>
  );
}
