"use client";

import { useState, useTransition } from "react";
import { avisarBoletim, enviarNovidadeTurma } from "@/app/actions/pais";

export function NovidadeTurma({ turmaId, turmaNome }: { turmaId: string; turmaNome: string }) {
  const [titulo, setTitulo] = useState("");
  const [texto, setTexto] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [pendente, iniciar] = useTransition();
  return (
    <div className="rounded-xl bg-white p-4 shadow-sm">
      <p className="font-bold text-[#1e3a5f]">📣 Novidade para os pais da {turmaNome}</p>
      <input value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Título (ex.: Reunião de pais)" className="mt-2 w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm text-neutral-900" />
      <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={4} placeholder="Mensagem para os pais" className="mt-2 w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm text-neutral-900" />
      <button
        disabled={pendente}
        onClick={() => {
          if (!confirm("Enviar esta novidade para todos os responsáveis da turma?")) return;
          iniciar(async () => {
            const r = await enviarNovidadeTurma(turmaId, { titulo, texto });
            setMsg(r.ok ? { ok: true, t: r.mensagem ?? "Enviado." } : { ok: false, t: r.erro });
            if (r.ok) { setTitulo(""); setTexto(""); }
          });
        }}
        className="mt-2 w-full rounded-lg bg-[#1e3a5f] py-2 text-sm font-bold text-white disabled:opacity-60"
      >
        {pendente ? "Enviando…" : "Enviar para os pais"}
      </button>
      {msg && <p className={`mt-2 text-sm ${msg.ok ? "text-[#16a34a]" : "text-[#dc2626]"}`}>{msg.t}</p>}
    </div>
  );
}

export function AvisarBoletimTurma({ turmaId }: { turmaId: string }) {
  const [periodo, setPeriodo] = useState("da semana");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [pendente, iniciar] = useTransition();
  return (
    <div className="rounded-xl bg-white p-4 shadow-sm">
      <p className="font-bold text-[#1e3a5f]">📊 Avisar que o boletim saiu</p>
      <select value={periodo} onChange={(e) => setPeriodo(e.target.value)} className="mt-2 w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm text-neutral-900">
        <option value="da semana">Boletim da semana</option>
        <option value="do mês">Boletim do mês</option>
        <option value="do semestre">Boletim do semestre</option>
      </select>
      <button
        disabled={pendente}
        onClick={() => iniciar(async () => {
          const r = await avisarBoletim(turmaId, `boletim ${periodo}`);
          setMsg(r.ok ? { ok: true, t: r.mensagem ?? "Avisado." } : { ok: false, t: r.erro });
        })}
        className="mt-2 w-full rounded-lg bg-[#f5a623] py-2 text-sm font-bold text-white disabled:opacity-60"
      >
        {pendente ? "Avisando…" : "Avisar todos os pais da turma"}
      </button>
      {msg && <p className={`mt-2 text-sm ${msg.ok ? "text-[#16a34a]" : "text-[#dc2626]"}`}>{msg.t}</p>}
    </div>
  );
}
