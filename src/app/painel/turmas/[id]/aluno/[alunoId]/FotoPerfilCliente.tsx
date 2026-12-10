"use client";

import { useRef, useState, useTransition } from "react";
import { salvarFotoAluno } from "@/app/actions/turmas";
import CameraAluno, { type ControleCamera } from "@/components/turmas/CameraAluno";
import { fotoDoArquivo, iniciaisDe } from "@/components/turmas/fotoAluno";

// Foto do aluno no perfil: clicar abre câmera, arquivo ou remover.
export default function FotoPerfilCliente({ turmaId, alunoId, nome, foto }: { turmaId: string; alunoId: string; nome: string; foto: string | null }) {
  const [aberto, setAberto] = useState(false);
  const [camera, setCamera] = useState(false);
  const [erro, setErro] = useState("");
  const [pendente, iniciar] = useTransition();
  const cameraRef = useRef<ControleCamera>(null);
  const arquivoRef = useRef<HTMLInputElement>(null);

  function salvar(nova: string | null) {
    setErro("");
    iniciar(async () => {
      const r = await salvarFotoAluno(turmaId, alunoId, nova);
      if (!r.ok) setErro(r.erro);
      else { setAberto(false); setCamera(false); }
    });
  }

  return (
    <div className="shrink-0">
      <button type="button" onClick={() => setAberto(true)} title="Trocar foto"
        className="group relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-[#f5d9a8] bg-[#eef2f8] text-3xl font-extrabold text-[#1e3a5f]">
        {foto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={foto} alt={nome} className="h-full w-full object-cover" />
        ) : iniciaisDe(nome)}
        <span className="absolute inset-x-0 bottom-0 bg-black/55 py-0.5 text-[10px] font-bold text-white opacity-80 group-hover:opacity-100">📷 foto</span>
      </button>

      {aberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => { setAberto(false); setCamera(false); }}>
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <p className="font-bold text-[#1e3a5f]">Foto de {nome}</p>
            {camera ? (
              <div className="mt-3 space-y-3">
                <CameraAluno ref={cameraRef} />
                <button type="button" disabled={pendente}
                  onClick={() => { const f = cameraRef.current?.tirar(); if (f) salvar(f); else setErro("A câmera ainda não abriu."); }}
                  className="w-full rounded-xl bg-[#f5a623] py-3 text-sm font-bold text-white disabled:opacity-60">
                  {pendente ? "Salvando..." : "📸 Tirar foto"}
                </button>
              </div>
            ) : (
              <div className="mt-4 grid gap-2">
                <button type="button" onClick={() => setCamera(true)} className="rounded-xl bg-[#1e3a5f] py-3 text-sm font-bold text-white">📷 Usar a câmera</button>
                <button type="button" onClick={() => arquivoRef.current?.click()} className="rounded-xl bg-[#f5a623] py-3 text-sm font-bold text-white">📁 Escolher arquivo</button>
                {foto && (
                  <button type="button" disabled={pendente} onClick={() => window.confirm("Remover a foto?") && salvar(null)}
                    className="rounded-xl border border-[#fecaca] bg-[#fef2f2] py-3 text-sm font-bold text-[#dc2626]">🗑️ Remover foto</button>
                )}
              </div>
            )}
            <input ref={arquivoRef} type="file" accept="image/*" className="hidden"
              onChange={async (e) => {
                const arq = e.target.files?.[0];
                e.target.value = "";
                if (!arq) return;
                try { salvar(await fotoDoArquivo(arq)); } catch (er) { setErro((er as Error).message); }
              }} />
            {erro && <p className="mt-2 text-sm text-red-600">{erro}</p>}
            <button type="button" onClick={() => { setAberto(false); setCamera(false); }} className="mt-3 w-full py-2 text-sm text-neutral-500">Fechar</button>
          </div>
        </div>
      )}
    </div>
  );
}
