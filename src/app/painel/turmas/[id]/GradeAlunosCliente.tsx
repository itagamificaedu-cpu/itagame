"use client";

import { useState, useTransition, type ReactNode } from "react";
import { editarAluno, removerAluno } from "@/app/actions/turmas";
import GerarPinCliente from "./GerarPinCliente";

export type AlunoCartao = {
  id: string;
  nome: string;
  foto: string | null;
  codigoSala: string | null;
  temPin: boolean;
  pinAtual: string | null;
  pontos: number;
  jogos: number;
  xp: number;
  frequencia: number | null;
};

const CORES = ["#1e3a5f", "#f5a623", "#27ae60", "#0e7490", "#7c3aed", "#e74c3c"];

function iniciais(nome: string) {
  const partes = nome.trim().split(/\s+/);
  return ((partes[0]?.[0] ?? "") + (partes.length > 1 ? partes[partes.length - 1][0] : "")).toUpperCase();
}

// Busca + botões do topo + grade de cartões de alunos (estilo ITA).
export default function GradeAlunosCliente({
  turmaId,
  turmaNome,
  alunos,
  painelNovoAluno,
  painelPins,
}: {
  turmaId: string;
  turmaNome: string;
  alunos: AlunoCartao[];
  painelNovoAluno: ReactNode;
  painelPins: ReactNode;
}) {
  const [busca, setBusca] = useState("");
  const [aberto, setAberto] = useState<"novo" | "pins" | null>(null);
  const termo = busca.trim().toLowerCase();
  const lista = termo
    ? alunos.filter((a) => a.nome.toLowerCase().includes(termo) || (a.codigoSala ?? "").toLowerCase().includes(termo))
    : alunos;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">🔍</span>
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar aluno por nome ou código..."
            className="w-full rounded-xl border border-neutral-200 bg-white py-3 pl-10 pr-4 text-sm shadow-sm outline-none focus:border-[#1e3a5f]"
          />
        </div>
        <button type="button" onClick={() => setAberto(aberto === "novo" ? null : "novo")}
          className="rounded-xl bg-[#1e3a5f] px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#162d4a]">
          ＋ Novo Aluno
        </button>
        <button type="button" onClick={() => setAberto(aberto === "pins" ? null : "pins")}
          className="rounded-xl bg-[#f5a623] px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#e0951a]">
          🔑 PINs
        </button>
        <a href={`/painel/turmas/${turmaId}/pins`}
          className="rounded-xl bg-[#f5a623] px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#e0951a]">
          🖨️ Lista de PINs
        </a>
        <a href={`/painel/turmas/${turmaId}/fotos`}
          className="rounded-xl bg-[#f5a623] px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#e0951a]">
          📷 Tirar Fotos
        </a>
        <a href={`/painel/turmas/${turmaId}/carteirinhas`}
          className="rounded-xl bg-[#1e3a5f] px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#162d4a]">
          🪪 Carteirinhas
        </a>
        <a href={`/painel/turmas/${turmaId}/autorizacao`}
          className="rounded-xl border border-[#1e3a5f] bg-white px-5 py-3 text-sm font-bold text-[#1e3a5f] shadow-sm hover:bg-[#eef2f8]">
          📝 Autorização dos pais
        </a>
      </div>

      {aberto === "novo" && <div className="mt-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">{painelNovoAluno}</div>}
      {aberto === "pins" && <div className="mt-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">{painelPins}</div>}

      <p className="mt-5 text-sm text-neutral-500">{lista.length} aluno(s)</p>

      {lista.length === 0 ? (
        <div className="mt-3 rounded-2xl border border-dashed border-neutral-300 bg-white p-8 text-center text-sm text-neutral-500">
          {alunos.length === 0 ? "Nenhum aluno cadastrado ainda. Clique em ＋ Novo Aluno." : "Nenhum aluno com esse nome ou código."}
        </div>
      ) : (
        <div className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {lista.map((a, i) => (
            <CartaoAluno key={a.id} aluno={a} turmaId={turmaId} turmaNome={turmaNome} cor={CORES[i % CORES.length]} />
          ))}
        </div>
      )}
    </div>
  );
}

function CartaoAluno({ aluno, turmaId, turmaNome, cor }: { aluno: AlunoCartao; turmaId: string; turmaNome: string; cor: string }) {
  const [modo, setModo] = useState<"normal" | "perfil" | "editar">("normal");
  const [nome, setNome] = useState(aluno.nome);
  const [erro, setErro] = useState("");
  const [pendente, iniciar] = useTransition();

  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full text-sm font-extrabold text-white" style={{ background: cor }}>
          {aluno.foto ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={aluno.foto} alt="" className="h-full w-full object-cover" />
          ) : iniciais(aluno.nome)}
        </div>
        <div className="min-w-0">
          <p className="truncate font-bold uppercase text-[#1e3a5f]" title={aluno.nome}>{aluno.nome}</p>
          <p className="font-mono text-xs font-bold text-[#f5a623]">{aluno.codigoSala ?? "sem código na Sala"}</p>
          <p className="truncate text-xs text-neutral-400">{turmaNome}</p>
        </div>
      </div>

      {modo === "perfil" && (
        <div className="mt-4 space-y-3 rounded-xl bg-[#f8fafc] p-3 text-sm">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div><p className="font-extrabold text-[#1e3a5f]">{aluno.xp}</p><p className="text-[11px] text-neutral-500">XP trilhas</p></div>
            <div><p className="font-extrabold text-[#1e3a5f]">{aluno.pontos}</p><p className="text-[11px] text-neutral-500">pts em {aluno.jogos} jogo(s)</p></div>
            <div><p className={`font-extrabold ${aluno.frequencia === null ? "text-neutral-300" : aluno.frequencia >= 75 ? "text-[#16a34a]" : "text-[#dc2626]"}`}>{aluno.frequencia === null ? "—" : `${aluno.frequencia}%`}</p><p className="text-[11px] text-neutral-500">frequência</p></div>
          </div>
          <GerarPinCliente turmaId={turmaId} alunoId={aluno.id} temPin={aluno.temPin} pinAtual={aluno.pinAtual} />
        </div>
      )}

      {modo === "editar" && (
        <div className="mt-4 space-y-2">
          <input value={nome} onChange={(e) => setNome(e.target.value)} className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm" />
          {erro && <p className="text-xs text-red-600">{erro}</p>}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => { setModo("normal"); setNome(aluno.nome); }}
              className="rounded-lg border border-neutral-300 py-2 text-sm font-semibold text-neutral-600">Cancelar</button>
            <button type="button" disabled={pendente}
              onClick={() => iniciar(async () => {
                const r = await editarAluno(turmaId, aluno.id, nome);
                if (r.ok) setModo("normal"); else setErro(r.erro);
              })}
              className="rounded-lg bg-[#1e3a5f] py-2 text-sm font-bold text-white disabled:opacity-60">
              {pendente ? "Salvando..." : "Salvar"}
            </button>
          </div>
        </div>
      )}

      <div className="mt-4 grid grid-cols-3 gap-2">
        <a href={`/painel/turmas/${turmaId}/aluno/${aluno.id}`}
          className="rounded-lg border border-[#bfdbfe] bg-[#eff6ff] py-2 text-center text-xs font-bold text-[#1d4ed8] hover:bg-[#dbeafe]">
          Ver perfil
        </a>
        <button type="button" onClick={() => setModo("editar")}
          className="rounded-lg border border-[#fde68a] bg-[#fffbeb] py-2 text-xs font-bold text-[#a16207] hover:bg-[#fef3c7]">
          Editar
        </button>
        <button type="button" disabled={pendente}
          onClick={() => {
            if (window.confirm(`Excluir ${aluno.nome} desta turma?\n\nEle sai da turma aqui no ItaGame. Na Sala Alunos Conectados ele continua.`)) {
              iniciar(() => removerAluno(turmaId, aluno.id));
            }
          }}
          className="rounded-lg border border-[#fecaca] bg-[#fef2f2] py-2 text-xs font-bold text-[#dc2626] hover:bg-[#fee2e2] disabled:opacity-60">
          Excluir
        </button>
      </div>
    </div>
  );
}
