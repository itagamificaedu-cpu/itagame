"use client";

import { useState, useTransition } from "react";
import {
  apagarOcorrencia, cadastrarResponsavel, desligarResponsavel, editarWhatsappResponsavel, novaSenhaResponsavel, registrarOcorrencia,
} from "@/app/actions/pais";

const TIPOS: [string, string][] = [
  ["disciplinar", "⚠️ Disciplinar"], ["elogio", "⭐ Elogio"], ["atraso", "⏰ Atraso"],
  ["saude", "🩺 Saúde"], ["tarefa", "📚 Tarefa não feita"], ["aviso", "📣 Aviso"],
];
const campo = "w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400";

export function FormOcorrencia({ alunoId, hoje, temResponsavel }: { alunoId: string; hoje: string; temResponsavel: boolean }) {
  const [tipo, setTipo] = useState("disciplinar");
  const [data, setData] = useState(hoje);
  const [descricao, setDescricao] = useState("");
  const [avisar, setAvisar] = useState(true);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [pendente, iniciar] = useTransition();
  return (
    <div className="rounded-xl bg-white p-4 shadow-sm">
      <p className="font-bold text-[#1e3a5f]">📝 Nova ocorrência</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <select value={tipo} onChange={(e) => setTipo(e.target.value)} className={campo}>{TIPOS.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>
        <input type="date" value={data} onChange={(e) => setData(e.target.value)} className={campo} />
      </div>
      <textarea value={descricao} onChange={(e) => setDescricao(e.target.value)} rows={4} placeholder="O que aconteceu? Escreva como você quer que os pais leiam." className={`${campo} mt-2`} />
      <label className="mt-2 flex items-center gap-2 text-sm text-neutral-700">
        <input type="checkbox" checked={avisar} onChange={(e) => setAvisar(e.target.checked)} /> Avisar os pais agora
      </label>
      {!temResponsavel && <p className="mt-1 text-xs text-[#dc2626]">Este aluno ainda não tem responsável cadastrado: a ocorrência fica no boletim, mas ninguém é avisado.</p>}
      <button
        disabled={pendente}
        onClick={() => iniciar(async () => {
          const r = await registrarOcorrencia(alunoId, { tipo, descricao, data, avisar });
          setMsg(r.ok ? { ok: true, t: r.mensagem ?? "Salvo." } : { ok: false, t: r.erro });
          if (r.ok) setDescricao("");
        })}
        className="mt-2 w-full rounded-lg bg-[#1e3a5f] py-2 text-sm font-bold text-white disabled:opacity-60"
      >
        {pendente ? "Salvando…" : "Salvar ocorrência"}
      </button>
      {msg && <p className={`mt-2 text-sm ${msg.ok ? "text-[#16a34a]" : "text-[#dc2626]"}`}>{msg.t}</p>}
    </div>
  );
}

export function BotaoApagarOcorrencia({ alunoId, ocorrenciaId }: { alunoId: string; ocorrenciaId: string }) {
  const [pendente, iniciar] = useTransition();
  return (
    <button
      disabled={pendente}
      title="Apagar ocorrência"
      onClick={() => { if (confirm("Apagar esta ocorrência? Ela some também do portal dos pais.")) iniciar(async () => { await apagarOcorrencia(alunoId, ocorrenciaId); }); }}
      className="text-xs text-neutral-400 hover:text-[#dc2626]"
    >
      🗑️
    </button>
  );
}

type Resp = { id: string; nome: string; codigo: string; pinTexto: string; whatsapp: string | null; parentesco: string; filhos: number; ultimoAcessoEm: string | null };

export function GestaoResponsaveis({ alunoId, alunoNome, responsaveis }: { alunoId: string; alunoNome: string; responsaveis: Resp[] }) {
  const [nome, setNome] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [parentesco, setParentesco] = useState("Mãe");
  const [irmao, setIrmao] = useState(false);
  const [codigoExistente, setCodigoExistente] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [pendente, iniciar] = useTransition();
  const fmtZap = (d: string | null) => (d ? `(${d.slice(0, 2)}) ${d.slice(2, -4)}-${d.slice(-4)}` : "sem WhatsApp");

  return (
    <div className="rounded-xl bg-white p-4 shadow-sm">
      <p className="font-bold text-[#1e3a5f]">👪 Responsáveis</p>
      {responsaveis.length === 0 && <p className="mt-1 text-sm text-neutral-500">Nenhum ainda. Cadastre abaixo: o sistema cria o código e a senha.</p>}
      <ul className="mt-2 space-y-3">
        {responsaveis.map((r) => (
          <li key={r.id} className="rounded-lg bg-[#f0f4f8] p-3 text-sm">
            <p className="font-bold text-[#1e3a5f]">{r.nome} <span className="font-normal text-neutral-500">· {r.parentesco}</span></p>
            <p className="mt-1 font-mono text-[13px]">Código <b>{r.codigo}</b> · Senha <b>{r.pinTexto}</b></p>
            <p className="text-xs text-neutral-500">📱 {fmtZap(r.whatsapp)}{r.filhos > 1 ? ` · ${r.filhos} filhos` : ""} · {r.ultimoAcessoEm ? `entrou em ${new Date(r.ultimoAcessoEm).toLocaleDateString("pt-BR")}` : "ainda não entrou"}</p>
            <div className="mt-2 flex flex-wrap gap-2 text-xs">
              <button disabled={pendente} onClick={() => { const n = prompt("WhatsApp com DDD (deixe vazio para tirar):", r.whatsapp ?? ""); if (n !== null) iniciar(async () => { const x = await editarWhatsappResponsavel(alunoId, r.id, n); if (!x.ok) setMsg({ ok: false, t: x.erro }); }); }} className="rounded bg-white px-2 py-1 font-bold text-[#1e3a5f] ring-1 ring-neutral-200">📱 WhatsApp</button>
              <button disabled={pendente} onClick={() => { if (confirm(`Criar senha nova para ${r.nome}? A antiga para de funcionar.`)) iniciar(async () => { const x = await novaSenhaResponsavel(alunoId, r.id); setMsg(x.ok ? { ok: true, t: `Senha nova: ${x.senha}` } : { ok: false, t: x.erro }); }); }} className="rounded bg-white px-2 py-1 font-bold text-[#1e3a5f] ring-1 ring-neutral-200">🔑 Senha nova</button>
              <button disabled={pendente} onClick={() => { if (confirm(`Tirar ${r.nome} dos responsáveis de ${alunoNome}?`)) iniciar(async () => { await desligarResponsavel(alunoId, r.id); }); }} className="rounded bg-white px-2 py-1 font-bold text-[#dc2626] ring-1 ring-neutral-200">Tirar</button>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-3 border-t border-neutral-100 pt-3">
        <p className="text-sm font-bold text-[#1e3a5f]">➕ Cadastrar responsável</p>
        <label className="mt-1 flex items-center gap-2 text-xs text-neutral-600">
          <input type="checkbox" checked={irmao} onChange={(e) => setIrmao(e.target.checked)} /> Já tem código (é pai de um irmão)
        </label>
        {irmao ? (
          <input value={codigoExistente} onChange={(e) => setCodigoExistente(e.target.value)} placeholder="Código do responsável, ex.: PAI-7K3M9" className={`${campo} mt-2 uppercase`} />
        ) : (
          <>
            <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome do responsável" className={`${campo} mt-2`} />
            <input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="WhatsApp com DDD, ex.: 88 99999-9999" inputMode="tel" className={`${campo} mt-2`} />
          </>
        )}
        <select value={parentesco} onChange={(e) => setParentesco(e.target.value)} className={`${campo} mt-2`}>
          {["Mãe", "Pai", "Avó", "Avô", "Tia", "Tio", "Irmã", "Irmão", "Responsável"].map((x) => <option key={x}>{x}</option>)}
        </select>
        <button
          disabled={pendente}
          onClick={() => iniciar(async () => {
            const r = await cadastrarResponsavel(alunoId, { nome, whatsapp, parentesco, codigoExistente: irmao ? codigoExistente : "" });
            if (!r.ok) return setMsg({ ok: false, t: r.erro });
            setMsg({ ok: true, t: r.codigo ? `Pronto! Código ${r.codigo} · senha ${r.senha}. Imprima a carta de acesso na tela da turma.` : r.mensagem ?? "Pronto." });
            setNome(""); setWhatsapp(""); setCodigoExistente("");
          })}
          className="mt-2 w-full rounded-lg bg-[#f5a623] py-2 text-sm font-bold text-white disabled:opacity-60"
        >
          {pendente ? "Salvando…" : "Cadastrar e gerar senha"}
        </button>
      </div>
      {msg && <p className={`mt-2 text-sm ${msg.ok ? "text-[#16a34a]" : "text-[#dc2626]"}`}>{msg.t}</p>}
    </div>
  );
}
