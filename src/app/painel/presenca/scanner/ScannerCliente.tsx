"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { registrarPresencaPorCodigo, type ResultadoLeitura } from "@/app/actions/presenca";

// Scanner da carteirinha da Sala (QR com o código DAC-...). Marca presente hoje.

type Leitura = ResultadoLeitura & { codigo: string; hora: string };

export default function ScannerCliente() {
  const leitorRef = useRef<{ clear: () => Promise<void> } | null>(null);
  const ultimoRef = useRef<{ codigo: string; em: number }>({ codigo: "", em: 0 });
  const [ligado, setLigado] = useState(false);
  const [leituras, setLeituras] = useState<Leitura[]>([]);
  const [manual, setManual] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function registrar(codigo: string) {
    const limpo = codigo.trim().toUpperCase();
    if (!limpo) return;
    // o mesmo QR fica na frente da câmera por alguns segundos: lê uma vez só
    const agora = Date.now();
    if (ultimoRef.current.codigo === limpo && agora - ultimoRef.current.em < 4000) return;
    ultimoRef.current = { codigo: limpo, em: agora };
    setEnviando(true);
    const r = await registrarPresencaPorCodigo(limpo).catch(() => ({ ok: false as const, erro: "Falha de conexão." }));
    setEnviando(false);
    const hora = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    setLeituras((l) => [{ ...r, codigo: limpo, hora }, ...l].slice(0, 40));
    if (r.ok && "vibrate" in navigator) navigator.vibrate?.(120);
  }

  async function ligar() {
    if (leitorRef.current) return;
    const { Html5QrcodeScanner } = await import("html5-qrcode");
    const leitor = new Html5QrcodeScanner("leitor-qr", { fps: 10, qrbox: { width: 240, height: 240 }, rememberLastUsedCamera: true }, false);
    leitor.render((texto) => registrar(texto), () => {});
    leitorRef.current = leitor;
    setLigado(true);
  }

  async function desligar() {
    try {
      await leitorRef.current?.clear();
    } catch {}
    leitorRef.current = null;
    setLigado(false);
  }

  useEffect(() => () => void leitorRef.current?.clear().catch(() => {}), []);

  const ultima = leituras[0];
  const presentesHoje = new Set(leituras.filter((l) => l.ok).map((l) => (l.ok ? l.nome : ""))).size;

  return (
    <main className="px-4 pb-12 pt-6 sm:px-8 lg:pt-8">
      <div className="mx-auto max-w-3xl">
        <Link href="/painel/presenca" className="text-sm font-semibold text-[#1e3a5f]">
          ← Presença
        </Link>
        <h1 className="mt-2 text-2xl font-extrabold text-[#1e3a5f]">📷 Scanner da carteirinha</h1>
        <p className="text-sm text-neutral-500">
          Aponte a câmera para o QR da carteirinha da Sala Alunos Conectados. O aluno fica presente hoje.
        </p>

        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <section className="rounded-xl bg-white p-4 shadow-sm">
            <div id="leitor-qr" className="overflow-hidden rounded-lg" />
            {!ligado ? (
              <button onClick={ligar} className="mt-2 w-full rounded-lg bg-[#1e3a5f] py-3 text-sm font-bold text-white hover:bg-[#162d4a]">
                Ligar a câmera
              </button>
            ) : (
              <button onClick={desligar} className="mt-3 w-full rounded-lg border border-neutral-300 py-2 text-sm font-semibold text-neutral-600">
                Desligar a câmera
              </button>
            )}
            <form
              className="mt-4 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                registrar(manual);
                setManual("");
              }}
            >
              <input
                value={manual}
                onChange={(e) => setManual(e.target.value)}
                placeholder="Ou digite o código (DAC-...)"
                className="flex-1 rounded-lg border border-neutral-300 px-3 py-2 text-sm uppercase"
              />
              <button disabled={enviando} className="rounded-lg bg-[#f5a623] px-4 text-sm font-bold text-white disabled:opacity-60">
                OK
              </button>
            </form>
          </section>

          <section className="space-y-3">
            {ultima ? (
              <div
                className="rounded-xl p-5 text-white shadow-sm"
                style={{ background: ultima.ok ? (ultima.jaEstava ? "#2c7a7b" : "#27ae60") : "#e74c3c" }}
              >
                <p className="text-xs font-bold uppercase tracking-wider text-white/80">{ultima.hora}</p>
                {ultima.ok ? (
                  <>
                    <p className="mt-1 text-xl font-extrabold">✅ {ultima.nome}</p>
                    <p className="text-sm text-white/90">
                      {ultima.turma} · {ultima.jaEstava ? "já estava presente" : "presente agora"}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="mt-1 text-xl font-extrabold">❌ Não registrado</p>
                    <p className="text-sm text-white/90">{ultima.erro}</p>
                  </>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-8 text-center text-sm text-neutral-500">
                {enviando ? "Conferindo..." : "Nenhuma leitura ainda."}
              </div>
            )}

            {leituras.length > 0 && (
              <div className="rounded-xl bg-white p-4 shadow-sm">
                <p className="text-sm font-bold text-[#1e3a5f]">Lidos agora: {presentesHoje}</p>
                <ul className="mt-2 max-h-72 space-y-1 overflow-y-auto text-sm">
                  {leituras.map((l, i) => (
                    <li key={i} className="flex justify-between gap-2 border-b border-neutral-100 py-1">
                      <span className={l.ok ? "text-[#2c3e50]" : "text-red-600"}>{l.ok ? l.nome : l.erro}</span>
                      <span className="text-xs text-neutral-400">{l.hora}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
