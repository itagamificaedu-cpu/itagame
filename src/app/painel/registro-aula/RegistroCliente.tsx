"use client";

import { useState, useTransition } from "react";
import { gerarObservacaoAula, marcarRegistroLancado } from "@/app/actions/registroAula";
import { LIMITE_OBSERVACAO, cortarObservacao } from "@/lib/registroAula";
import { BotaoCopiar } from "./BotoesRegistro";

type Item = { id: string; ordem: number; periodo: string | null; conteudo: string; subconteudo: string; descricao: string };

export default function RegistroCliente({
  planoId,
  dia,
  itens,
  itemInicial,
  jaLancado,
  observacaoInicial,
  faltasPorTurma,
}: {
  planoId: string;
  dia: string;
  itens: Item[];
  itemInicial: string;
  jaLancado: { conteudo: string; subconteudo: string; observacao: string } | null;
  observacaoInicial: string;
  faltasPorTurma: { nome: string; alunos: string[] }[];
}) {
  const [itemId, setItemId] = useState(itemInicial);
  const [observacao, setObservacao] = useState(observacaoInicial);
  const [comoFoi, setComoFoi] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [gerando, iniciarGeracao] = useTransition();
  const [salvando, iniciarSalvar] = useTransition();
  const [lancado, setLancado] = useState(!!jaLancado);

  const item = itens.find((i) => i.id === itemId) ?? itens[0];

  function trocarItem(id: string) {
    setItemId(id);
    const novo = itens.find((i) => i.id === id);
    if (novo) setObservacao(cortarObservacao(novo.descricao));
    setLancado(false);
  }

  function escreverComIa() {
    setErro(null);
    iniciarGeracao(async () => {
      const r = await gerarObservacaoAula({ planoId, itemId: item.id, data: dia, oQueAconteceu: comoFoi });
      if (r.ok) {
        setObservacao(r.observacao);
        setLancado(false);
      } else setErro(r.erro);
    });
  }

  function marcarLancado() {
    iniciarSalvar(async () => {
      await marcarRegistroLancado({
        planoId,
        itemId: item.id,
        data: dia,
        conteudo: item.conteudo,
        subconteudo: item.subconteudo,
        observacao,
      });
      setLancado(true);
    });
  }

  const tamanho = observacao.length;
  const totalFaltas = faltasPorTurma.reduce((s, t) => s + t.alunos.length, 0);

  return (
    <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_300px]">
      <section className="rounded-xl bg-white p-6 shadow-sm">
        <label className="block text-sm font-semibold text-[#1e3a5f]">
          Aula do plano
          <select
            value={item.id}
            onChange={(e) => trocarItem(e.target.value)}
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm text-neutral-900"
          >
            {itens.map((i) => (
              <option key={i.id} value={i.id}>
                {i.ordem}ª aula{i.periodo ? ` · ${i.periodo}` : ""} · {i.subconteudo.slice(0, 80)}
              </option>
            ))}
          </select>
        </label>

        <div className="mt-5 space-y-4">
          <Campo rotulo="Conteúdo" texto={item.conteudo} />
          <Campo rotulo="Subconteúdo" texto={item.subconteudo} />

          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wider text-neutral-500">Observação</p>
              <BotaoCopiar texto={observacao} />
            </div>
            <textarea
              value={observacao}
              onChange={(e) => {
                setObservacao(e.target.value.slice(0, LIMITE_OBSERVACAO));
                setLancado(false);
              }}
              rows={4}
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-justify text-sm text-neutral-900"
            />
            <p className={`text-right text-xs ${tamanho >= LIMITE_OBSERVACAO ? "font-bold text-red-600" : "text-neutral-400"}`}>
              {tamanho} de {LIMITE_OBSERVACAO} letras
            </p>
          </div>

          <div className="rounded-lg bg-[#f4f6fa] p-4">
            <p className="text-sm font-semibold text-[#1e3a5f]">Quer ajustar ao que aconteceu hoje?</p>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <input
                value={comoFoi}
                onChange={(e) => setComoFoi(e.target.value)}
                maxLength={500}
                placeholder="Ex.: fizemos em dupla e terminamos com apresentação"
                className="flex-1 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900"
              />
              <button
                type="button"
                onClick={escreverComIa}
                disabled={gerando}
                className="rounded-lg bg-[#f5a623] px-4 py-2 text-sm font-bold text-white shadow-sm hover:brightness-105 disabled:opacity-60"
              >
                {gerando ? "Escrevendo..." : "✨ Escrever com IA"}
              </button>
            </div>
            <p className="mt-2 text-xs text-neutral-500">A IA recebe só o conteúdo e o que você escreveu. Nenhum nome de aluno vai para ela.</p>
            {erro && <p className="mt-2 text-sm font-semibold text-red-600">{erro}</p>}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-neutral-100 pt-5">
          <button
            type="button"
            onClick={marcarLancado}
            disabled={salvando || lancado}
            className="rounded-lg bg-[#27ae60] px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:brightness-105 disabled:opacity-60"
          >
            {lancado ? "✓ Marcada como lançada" : salvando ? "Salvando..." : "Já lancei no Diário"}
          </button>
          <p className="max-w-md text-justify text-xs text-neutral-500">
            Marcar só serve para o ItaGame sugerir a próxima aula do plano amanhã. O registro oficial é o do Diário Online.
          </p>
        </div>
      </section>

      <aside className="h-fit rounded-xl bg-white p-5 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-wider text-neutral-500">Faltas deste dia</p>
        <p className="mt-1 text-xs text-neutral-500">Tiradas da Presença do ItaGame. No Diário, desmarque só estes.</p>
        <ul className="mt-3 space-y-3 text-sm">
          {faltasPorTurma.map((t) => (
            <li key={t.nome}>
              <p className="font-bold text-[#1e3a5f]">{t.nome}</p>
              {t.alunos.length ? (
                <p className="text-neutral-700">{t.alunos.join(", ")}</p>
              ) : (
                <p className="text-neutral-400">Nenhuma falta marcada</p>
              )}
            </li>
          ))}
        </ul>
        {totalFaltas === 0 && (
          <p className="mt-3 text-xs text-neutral-400">Se a chamada não foi feita no ItaGame, esta lista fica vazia.</p>
        )}
      </aside>
    </div>
  );
}

function Campo({ rotulo, texto }: { rotulo: string; texto: string }) {
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wider text-neutral-500">{rotulo}</p>
        <BotaoCopiar texto={texto} />
      </div>
      <p className="mt-1 rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-neutral-900">{texto}</p>
    </div>
  );
}
