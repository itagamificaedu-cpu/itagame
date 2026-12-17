"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { apagarPlanoAula, salvarPlanoAula } from "@/app/actions/registroAula";
import { lerItensDoPlano } from "@/lib/registroAula";

const campo = "mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm text-neutral-900";

export default function FormularioPlano({
  turmas,
  plano,
}: {
  turmas: { id: string; nome: string }[];
  plano: { id: string; nome: string; disciplina: string; turmaIds: string[] } | null;
}) {
  const router = useRouter();
  const [nome, setNome] = useState(plano?.nome ?? "");
  const [disciplina, setDisciplina] = useState(plano?.disciplina ?? "");
  const [turmaIds, setTurmaIds] = useState<string[]>(plano?.turmaIds ?? []);
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, iniciar] = useTransition();

  const lidos = useMemo(() => lerItensDoPlano(texto), [texto]);

  function alternar(id: string) {
    setTurmaIds((atual) => (atual.includes(id) ? atual.filter((t) => t !== id) : [...atual, id]));
  }

  function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    iniciar(async () => {
      const r = await salvarPlanoAula({ id: plano?.id, nome, disciplina, turmaIds, textoItens: texto });
      if (!r.ok) {
        setErro(r.erro);
        return;
      }
      router.push(`/painel/registro-aula?plano=${r.id}`);
    });
  }

  function apagar() {
    if (!plano || !confirm("Apagar este plano e as marcações de aulas lançadas? No Diário Online nada muda.")) return;
    iniciar(async () => {
      await apagarPlanoAula(plano.id);
      router.push("/painel/registro-aula");
    });
  }

  return (
    <form onSubmit={salvar} className="mt-6 space-y-5 rounded-xl bg-white p-6 shadow-sm">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold text-[#1e3a5f]">
          Nome do plano
          <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Humanidade 9º ano" className={campo} />
        </label>
        <label className="text-sm font-semibold text-[#1e3a5f]">
          Disciplina (como está no Diário)
          <input value={disciplina} onChange={(e) => setDisciplina(e.target.value)} placeholder="Ex.: Humanidade e Conexões Culturais" className={campo} />
        </label>
      </div>

      <div>
        <p className="text-sm font-semibold text-[#1e3a5f]">Turmas com esta aula</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {turmas.map((t) => {
            const marcada = turmaIds.includes(t.id);
            return (
              <button
                type="button"
                key={t.id}
                onClick={() => alternar(t.id)}
                className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${
                  marcada ? "border-[#1e3a5f] bg-[#1e3a5f] text-white" : "border-neutral-300 text-neutral-600 hover:border-[#1e3a5f]"
                }`}
              >
                {marcada ? "✓ " : ""}
                {t.nome}
              </button>
            );
          })}
        </div>
      </div>

      <label className="block text-sm font-semibold text-[#1e3a5f]">
        {plano ? "Aulas do plano (cole de novo só se quiser trocar todas)" : "Aulas do plano"}
        <textarea
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          rows={9}
          placeholder={"Copie do Excel as colunas Período, Conteúdo, Subconteúdo e Descrição e cole aqui.\nOu escreva uma aula por linha, assim:\nIdentidade e cultura; Quem sou eu: identidade e projeto de vida; Roda de conversa e cartaz Quem sou eu"}
          className={`${campo} font-mono text-xs`}
        />
      </label>
      {texto.trim() && (
        <p className="text-sm text-neutral-600">
          {lidos.length ? (
            <>
              <strong className="text-[#1e3a5f]">{lidos.length} aulas</strong> encontradas. A primeira: {lidos[0].conteudo} · {lidos[0].subconteudo}
            </>
          ) : (
            "Não achei nenhuma aula. Cada linha precisa de pelo menos conteúdo e subconteúdo."
          )}
        </p>
      )}

      {erro && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{erro}</p>}

      <div className="flex flex-wrap items-center gap-3">
        <button disabled={salvando} className="rounded-lg bg-[#1e3a5f] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#162d4a] disabled:opacity-60">
          {salvando ? "Salvando..." : "Salvar plano"}
        </button>
        {plano && (
          <button type="button" onClick={apagar} disabled={salvando} className="text-sm font-semibold text-neutral-400 hover:text-red-600">
            Apagar plano
          </button>
        )}
      </div>
    </form>
  );
}
