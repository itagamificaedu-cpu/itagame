"use client";

import { useState } from "react";
import { inscreverAulaAberta } from "@/app/actions/aulaAberta";

const campo =
  "mt-1 w-full rounded-xl border border-neutral-300 bg-white px-4 py-3 text-base text-neutral-900 placeholder:text-neutral-400 focus:border-[#1E3A5F] focus:outline-none focus:ring-2 focus:ring-[#F5A623]/50";

const PERFIS = [
  { valor: "dono_negocio", rotulo: "Tenho um negócio" },
  { valor: "trabalha", rotulo: "Trabalho e quero aprender tecnologia" },
  { valor: "professor", rotulo: "Sou professor(a)" },
  { valor: "estudante", rotulo: "Sou estudante" },
  { valor: "outro", rotulo: "Outro" },
];

const WHATSAPP_ITA = "5588988411890";

function mascaraWhatsapp(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : "";
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function FormularioAulaAberta() {
  const [nome, setNome] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [perfil, setPerfil] = useState("");
  const [negocio, setNegocio] = useState("");
  const [aceitaContato, setAceitaContato] = useState(false);
  const [nomeMeio, setNomeMeio] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [pronto, setPronto] = useState<{ jaInscrito: boolean } | null>(null);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    const r = await inscreverAulaAberta({ nome, whatsapp, perfil, negocio, aceitaContato, nomeMeio });
    setEnviando(false);
    if (!r.ok) {
      setErro(r.erro);
      return;
    }
    setPronto({ jaInscrito: r.jaInscrito });
  }

  if (pronto) {
    const texto = encodeURIComponent(`Olá! Me inscrevi na aula aberta "Faça seu primeiro app com IA hoje". Meu nome é ${nome.trim()}.`);
    return (
      <div className="rounded-3xl bg-white p-8 text-center shadow-xl" data-inscricao-ok>
        <p className="text-5xl">🎉</p>
        <h3 className="mt-3 text-2xl font-extrabold text-[#1E3A5F]">
          {pronto.jaInscrito ? "Sua inscrição foi atualizada!" : "Inscrição recebida!"}
        </h3>
        <p className="mt-3 text-justify text-neutral-600">
          Vamos te chamar no WhatsApp com a data, o horário e o local da aula. Se quiser adiantar, mande uma mensagem
          agora para a ITA.
        </p>
        <a
          href={`https://wa.me/${WHATSAPP_ITA}?text=${texto}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-block rounded-2xl bg-[#25D366] px-8 py-4 text-lg font-extrabold text-white shadow-lg transition hover:brightness-105"
        >
          Falar com a ITA no WhatsApp
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={enviar} className="space-y-4 rounded-3xl bg-white p-6 shadow-xl sm:p-8">
      <input
        type="text"
        value={nomeMeio}
        onChange={(e) => setNomeMeio(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
        aria-hidden="true"
      />
      <label className="block">
        <span className="text-sm font-bold text-neutral-700">Seu nome</span>
        <input value={nome} onChange={(e) => setNome(e.target.value)} required maxLength={120} className={campo} name="nome" />
      </label>
      <label className="block">
        <span className="text-sm font-bold text-neutral-700">Seu WhatsApp, com DDD</span>
        <input
          value={whatsapp}
          onChange={(e) => setWhatsapp(mascaraWhatsapp(e.target.value))}
          required
          inputMode="tel"
          placeholder="(88) 99999-9999"
          className={campo}
          name="whatsapp"
        />
      </label>
      <label className="block">
        <span className="text-sm font-bold text-neutral-700">O que melhor descreve você?</span>
        <select value={perfil} onChange={(e) => setPerfil(e.target.value)} required className={campo} name="perfil">
          <option value="">Escolha uma opção</option>
          {PERFIS.map((p) => (
            <option key={p.valor} value={p.valor}>
              {p.rotulo}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="text-sm font-bold text-neutral-700">
          Nome do seu negócio <span className="font-normal text-neutral-400">(se tiver)</span>
        </span>
        <input value={negocio} onChange={(e) => setNegocio(e.target.value)} maxLength={120} className={campo} name="negocio" />
      </label>
      <label className="flex items-start gap-3 text-sm text-neutral-600">
        <input
          type="checkbox"
          checked={aceitaContato}
          onChange={(e) => setAceitaContato(e.target.checked)}
          className="mt-1 h-5 w-5 accent-[#1E3A5F]"
          name="aceitaContato"
        />
        <span className="text-justify">
          Aceito receber pelo WhatsApp a confirmação da aula e informações da ITA Tecnologia Educacional. Meus dados
          servem só para isso.
        </span>
      </label>
      {erro && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{erro}</p>}
      <button
        type="submit"
        disabled={enviando}
        className="w-full rounded-2xl bg-[#F5A623] py-4 text-lg font-extrabold text-[#12263F] shadow-lg transition hover:brightness-105 disabled:opacity-60"
      >
        {enviando ? "Enviando..." : "Quero minha vaga gratuita"}
      </button>
    </form>
  );
}
