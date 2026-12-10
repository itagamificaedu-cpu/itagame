"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { salvarFotoAluno } from "@/app/actions/turmas";
import CameraAluno, { type ControleCamera } from "@/components/turmas/CameraAluno";
import { fotoDoArquivo, iniciaisDe } from "@/components/turmas/fotoAluno";

type AlunoFoto = { id: string; nome: string; foto: string | null };

// Tirar as fotos da turma em sequência: escolhe o aluno, tira a foto e já passa
// para o próximo que ainda está sem foto. Barra de espaço também tira a foto.
export default function TirarFotosCliente({ turmaId, alunos: iniciais }: { turmaId: string; alunos: AlunoFoto[] }) {
  const [alunos, setAlunos] = useState(iniciais);
  const [atual, setAtual] = useState(() => (iniciais.find((a) => !a.foto) ?? iniciais[0])?.id ?? "");
  const [frontal, setFrontal] = useState(true);
  const [aviso, setAviso] = useState("");
  const [pendente, iniciar] = useTransition();
  const cameraRef = useRef<ControleCamera>(null);
  const arquivoRef = useRef<HTMLInputElement>(null);
  const comFoto = alunos.filter((a) => a.foto).length;
  const aluno = alunos.find((a) => a.id === atual);

  function guardar(foto: string) {
    if (!aluno) return;
    const alvo = aluno;
    iniciar(async () => {
      const r = await salvarFotoAluno(turmaId, alvo.id, foto);
      if (!r.ok) { setAviso(r.erro); return; }
      const nova = alunos.map((a) => (a.id === alvo.id ? { ...a, foto } : a));
      setAlunos(nova);
      setAviso(`✅ Foto de ${alvo.nome} salva.`);
      const i = nova.findIndex((a) => a.id === alvo.id);
      const proximo = [...nova.slice(i + 1), ...nova.slice(0, i)].find((a) => !a.foto);
      if (proximo) setAtual(proximo.id);
    });
  }

  function tirar() {
    const f = cameraRef.current?.tirar();
    if (f) guardar(f); else setAviso("A câmera ainda não abriu.");
  }

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.code === "Space" && (e.target as HTMLElement).tagName !== "INPUT") { e.preventDefault(); tirar(); }
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  });

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_1fr]">
      <div className="space-y-3">
        <CameraAluno ref={cameraRef} frontal={frontal} />
        <div className="rounded-2xl bg-white p-4 text-center shadow-sm ring-1 ring-black/5">
          <p className="text-xs uppercase text-neutral-500">Agora</p>
          <p className="text-lg font-extrabold uppercase text-[#1e3a5f]">{aluno?.nome ?? "Escolha um aluno"}</p>
          <button type="button" onClick={tirar} disabled={pendente || !aluno}
            className="mt-3 w-full rounded-xl bg-[#f5a623] py-4 text-base font-extrabold text-white shadow-sm hover:bg-[#e0951a] disabled:opacity-60">
            {pendente ? "Salvando..." : "📸 Tirar foto (barra de espaço)"}
          </button>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setFrontal(!frontal)} className="rounded-lg border border-neutral-300 py-2 text-xs font-bold text-neutral-600">🔄 Virar câmera</button>
            <button type="button" onClick={() => arquivoRef.current?.click()} className="rounded-lg border border-neutral-300 py-2 text-xs font-bold text-neutral-600">📁 Escolher arquivo</button>
          </div>
          <input ref={arquivoRef} type="file" accept="image/*" className="hidden"
            onChange={async (e) => {
              const arq = e.target.files?.[0];
              e.target.value = "";
              if (arq) { try { guardar(await fotoDoArquivo(arq)); } catch (er) { setAviso((er as Error).message); } }
            }} />
          {aviso && <p className="mt-2 text-sm text-neutral-600">{aviso}</p>}
        </div>
      </div>

      <div>
        <p className="text-sm text-neutral-500">{comFoto} de {alunos.length} alunos com foto · clique no aluno para escolher</p>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {alunos.map((a) => (
            <button key={a.id} type="button" onClick={() => setAtual(a.id)}
              className={`flex items-center gap-2 rounded-xl bg-white p-2 text-left shadow-sm ring-2 ${a.id === atual ? "ring-[#f5a623]" : "ring-transparent"}`}>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#eef2f8] text-xs font-extrabold text-[#1e3a5f]">
                {a.foto ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={a.foto} alt="" className="h-full w-full object-cover" />
                ) : iniciaisDe(a.nome)}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-xs font-bold text-[#1e3a5f]">{a.nome}</span>
                <span className={`text-[10px] font-bold ${a.foto ? "text-[#16a34a]" : "text-neutral-400"}`}>{a.foto ? "✓ com foto" : "sem foto"}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
