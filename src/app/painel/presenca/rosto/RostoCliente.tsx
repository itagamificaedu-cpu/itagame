"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { marcarPresenca } from "@/app/actions/presenca";
import { apagarRosto, cadastrarRosto, descritoresDaTurma, registrarPresencaPorRosto, type AlunoComRosto } from "@/app/actions/presencaRosto";

// Chamada por rosto (16/12/2026), com @vladmandic/face-api carregado da internet só quando a câmera abre.
// Regras para não marcar o aluno errado: distância < 0,45, folga sobre o 2º mais parecido,
// o mesmo aluno em 3 quadros seguidos e uma piscada (para ninguém usar foto no celular).

/* eslint-disable @typescript-eslint/no-explicit-any */
const BASE = "https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15";
const LIMIAR = 0.45;
const FOLGA = 0.06;
const QUADROS = 3;

type Aluno = { id: string; nome: string; temRosto: boolean; status: string | null; origem: string | null; hora: string | null };

let carregando: Promise<any> | null = null;
function carregarFaceApi(): Promise<any> {
  if (!carregando) {
    carregando = (async () => {
      // import de um endereço da internet: feito em tempo de execução para o empacotador não tentar juntar
      const importar = new Function("u", "return import(u)") as (u: string) => Promise<any>;
      const faceapi: any = await importar(`${BASE}/dist/face-api.esm.js`);
      await faceapi.tf.ready();
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(`${BASE}/model`),
        faceapi.nets.faceLandmark68Net.loadFromUri(`${BASE}/model`),
        faceapi.nets.faceRecognitionNet.loadFromUri(`${BASE}/model`),
      ]);
      return faceapi;
    })().catch((e) => {
      carregando = null;
      throw e;
    });
  }
  return carregando;
}

/** Abertura dos olhos pelos 12 pontos dos olhos. Olho fechado = número menor. */
function aberturaOlhos(marcos: any) {
  const pts = marcos.positions;
  const d = (a: any, b: any) => Math.hypot(a.x - b.x, a.y - b.y);
  const olho = (p: any[]) => (d(p[1], p[5]) + d(p[2], p[4])) / (2 * d(p[0], p[3]));
  return (olho(pts.slice(36, 42)) + olho(pts.slice(42, 48))) / 2;
}

function bip(ok: boolean) {
  try {
    const Ctx = window.AudioContext || (window as any).webkitAudioContext;
    const ctx = new Ctx();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = ok ? 880 : 330;
    g.gain.setValueAtTime(0.2, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    o.connect(g);
    g.connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.26);
    if ("vibrate" in navigator) navigator.vibrate?.(ok ? 120 : 60);
  } catch {}
}

function useCamera(ligada: boolean, frente: boolean) {
  const video = useRef<HTMLVideoElement | null>(null);
  const [erro, setErro] = useState("");
  const [pronta, setPronta] = useState(false);
  useEffect(() => {
    if (!ligada) return;
    let stream: MediaStream | null = null;
    let cancelado = false;
    setPronta(false);
    setErro("");
    if (!navigator.mediaDevices) {
      setErro("Este navegador não deixa usar a câmera.");
      return;
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: frente ? "user" : "environment", width: { ideal: 640 }, height: { ideal: 480 } }, audio: false })
      .then((s) => {
        if (cancelado || !video.current) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        video.current.srcObject = s;
        video.current.play().finally(() => setPronta(true));
      })
      .catch(() => setErro("Não consegui abrir a câmera. Permita o uso da câmera no navegador e tente de novo."));
    return () => {
      cancelado = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [ligada, frente]);
  return { video, erro, pronta };
}

type Caixa = { x: number; y: number; w: number; h: number; cor: string } | null;

function TelaCamera({
  video,
  erro,
  pronta,
  frente,
  trocar,
  children,
}: {
  video: React.RefObject<HTMLVideoElement | null>;
  erro: string;
  pronta: boolean;
  frente: boolean;
  trocar: () => void;
  children?: React.ReactNode;
}) {
  return (
    <div className="relative w-full overflow-hidden rounded-xl bg-slate-900" style={{ aspectRatio: "4 / 3" }}>
      <video ref={video} playsInline muted className="absolute inset-0 h-full w-full object-cover" style={{ transform: "scaleX(-1)" }} />
      {!pronta && !erro && <p className="absolute inset-0 flex items-center justify-center font-bold text-white">📷 Abrindo a câmera...</p>}
      {erro && <p className="absolute inset-0 flex items-center justify-center px-6 text-center font-bold text-white">{erro}</p>}
      {children}
      <button type="button" onClick={trocar} className="absolute right-3 top-3 rounded-full bg-white/85 px-3 py-1 text-xs font-bold text-[#1e3a5f]">
        🔄 {frente ? "Câmera de trás" : "Câmera da frente"}
      </button>
    </div>
  );
}

function CaixaRosto({ caixa }: { caixa: Caixa }) {
  if (!caixa) return null;
  return (
    <div
      className="pointer-events-none absolute rounded-xl"
      style={{
        left: `${(1 - caixa.x - caixa.w) * 100}%`,
        top: `${caixa.y * 100}%`,
        width: `${caixa.w * 100}%`,
        height: `${caixa.h * 100}%`,
        border: `4px solid ${caixa.cor}`,
      }}
    />
  );
}

// ------------------------------------------------------------------ CHAMADA
function Chamada({ turmaId, alunos, hoje }: { turmaId: string; alunos: Aluno[]; hoje: string }) {
  const router = useRouter();
  const [ligada, setLigada] = useState(false);
  const [frente, setFrente] = useState(true);
  const { video, erro, pronta } = useCamera(ligada, frente);
  const [faceapi, setFaceapi] = useState<any>(null);
  const [erroModelo, setErroModelo] = useState("");
  const [pedirPiscada, setPedirPiscada] = useState(true);
  const [aviso, setAviso] = useState<{ tipo: "ok" | "ja" | "pisque" | "nao"; texto: string } | null>(null);
  const [caixa, setCaixa] = useState<Caixa>(null);
  const [cadastrados, setCadastrados] = useState<AlunoComRosto[] | null>(null);
  const [salvando, setSalvando] = useState<string | null>(null);
  const estado = useRef({ candidato: "", seguidos: 0, olhos: [] as number[], piscou: false, recentes: new Map<string, number>(), semMatch: 0 });
  const piscadaRef = useRef(pedirPiscada);
  useEffect(() => {
    piscadaRef.current = pedirPiscada;
  }, [pedirPiscada]);

  useEffect(() => {
    descritoresDaTurma(turmaId).then(setCadastrados).catch(() => setCadastrados([]));
  }, [turmaId]);

  useEffect(() => {
    if (!ligada) return;
    carregarFaceApi()
      .then(setFaceapi)
      .catch(() => setErroModelo("Não consegui baixar o reconhecimento de rosto. Confira a internet."));
  }, [ligada]);

  useEffect(() => {
    if (!faceapi || !pronta || !cadastrados?.length) return;
    let parar = false;
    let tm: ReturnType<typeof setTimeout>;
    const opcoes = new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 });
    const s = estado.current;
    const zerar = () => {
      s.candidato = "";
      s.seguidos = 0;
      s.olhos = [];
      s.piscou = false;
    };
    const passo = async () => {
      if (parar) return;
      const v = video.current;
      try {
        if (v && v.readyState >= 2) {
          const det = await faceapi.detectSingleFace(v, opcoes).withFaceLandmarks().withFaceDescriptor();
          if (parar) return;
          if (!det) {
            setCaixa(null);
            zerar();
            s.semMatch = 0;
            setAviso((a) => (a?.tipo === "ok" || a?.tipo === "ja" ? a : null));
          } else {
            const b = det.detection.box;
            const c = { x: b.x / v.videoWidth, y: b.y / v.videoHeight, w: b.width / v.videoWidth, h: b.height / v.videoHeight };
            let melhor: (AlunoComRosto & { dist: number }) | null = null;
            let segundo = Infinity;
            for (const a of cadastrados) {
              const dist = Math.min(...a.descritores.map((d) => faceapi.euclideanDistance(det.descriptor, d)));
              if (!melhor || dist < melhor.dist) {
                if (melhor) segundo = Math.min(segundo, melhor.dist);
                melhor = { ...a, dist };
              } else segundo = Math.min(segundo, dist);
            }
            const aceito = melhor && melhor.dist < LIMIAR && segundo - melhor.dist >= FOLGA;
            if (!aceito || !melhor) {
              zerar();
              s.semMatch += 1;
              setCaixa({ ...c, cor: "#f59e0b" });
              if (s.semMatch >= 12) setAviso({ tipo: "nao", texto: "🤔 Não reconheci. Chegue mais perto ou chame o professor." });
            } else {
              s.semMatch = 0;
              if (s.candidato === melhor.id) s.seguidos += 1;
              else {
                zerar();
                s.candidato = melhor.id;
                s.seguidos = 1;
              }
              const ab = aberturaOlhos(det.landmarks);
              s.olhos.push(ab);
              if (s.olhos.length > 20) s.olhos.shift();
              if (s.olhos.length >= 3 && ab < Math.max(...s.olhos) * 0.72) s.piscou = true;
              setCaixa({ ...c, cor: "#22c55e" });
              const ultimo = s.recentes.get(melhor.id) || 0;
              if (s.seguidos >= QUADROS && Date.now() - ultimo > 8000) {
                if (piscadaRef.current && !s.piscou) {
                  setAviso({ tipo: "pisque", texto: `👁️ ${melhor.nome.split(" ")[0]}, pisque os olhos!` });
                } else {
                  s.recentes.set(melhor.id, Date.now());
                  zerar();
                  const r = await registrarPresencaPorRosto(turmaId, melhor.id).catch(() => ({ ok: false as const, erro: "Falha de conexão." }));
                  if (r.ok) {
                    bip(true);
                    setAviso({ tipo: r.jaEstava ? "ja" : "ok", texto: r.jaEstava ? `👍 ${r.nome}, você já estava presente hoje.` : `✅ Presença: ${r.nome}` });
                    router.refresh();
                  } else {
                    bip(false);
                    setAviso({ tipo: "nao", texto: r.erro });
                  }
                  setTimeout(() => setAviso((a) => (a?.tipo === "ok" || a?.tipo === "ja" ? null : a)), 3000);
                }
              }
            }
          }
        }
      } catch {
        /* quadro com erro: segue para o próximo */
      }
      if (!parar) tm = setTimeout(passo, 90);
    };
    passo();
    return () => {
      parar = true;
      clearTimeout(tm);
    };
  }, [faceapi, pronta, cadastrados, turmaId, router, video]);

  async function alternar(a: Aluno) {
    setSalvando(a.id);
    try {
      await marcarPresenca(turmaId, a.id, hoje, a.status === "presente" ? null : "presente");
      router.refresh();
    } finally {
      setSalvando(null);
    }
  }

  const cores = { ok: "#16a34a", ja: "#2563eb", pisque: "#d97706", nao: "#dc2626" };
  const presentes = alunos.filter((a) => a.status === "presente").length;

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
      <section>
        {!ligada ? (
          <div className="rounded-xl bg-white p-8 text-center shadow-sm">
            <p className="text-5xl">📸</p>
            <p className="mt-2 font-bold text-[#1e3a5f]">Chamada por rosto</p>
            <p className="mt-1 text-sm text-neutral-500">
              {cadastrados === null
                ? "Carregando..."
                : cadastrados.length
                  ? `${cadastrados.length} aluno(s) desta turma têm o rosto cadastrado.`
                  : 'Nenhum aluno desta turma tem rosto cadastrado ainda. Use "Cadastrar rostos" primeiro.'}
            </p>
            <button
              type="button"
              disabled={!cadastrados?.length}
              onClick={() => setLigada(true)}
              className="mt-4 rounded-lg bg-[#1e3a5f] px-6 py-3 text-sm font-bold text-white hover:bg-[#162d4a] disabled:opacity-40"
            >
              ▶ Ligar a câmera
            </button>
          </div>
        ) : (
          <>
            <TelaCamera video={video} erro={erro || erroModelo} pronta={pronta && !!faceapi} frente={frente} trocar={() => setFrente((f) => !f)}>
              {pronta && !faceapi && !erroModelo && <p className="absolute inset-x-0 top-3 text-center font-bold text-white">🧠 Carregando o reconhecimento...</p>}
              <CaixaRosto caixa={caixa} />
              {aviso && (
                <div className="absolute inset-x-3 bottom-3 rounded-xl px-4 py-3 text-center text-xl font-extrabold text-white" style={{ background: cores[aviso.tipo] }}>
                  {aviso.texto}
                </div>
              )}
            </TelaCamera>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-sm font-semibold text-[#1e3a5f]">
                <input type="checkbox" checked={pedirPiscada} onChange={(e) => setPedirPiscada(e.target.checked)} />
                Pedir piscada (não deixa usar foto no celular)
              </label>
              <button type="button" onClick={() => setLigada(false)} className="rounded-lg border border-neutral-300 px-4 py-2 text-sm font-semibold text-neutral-600">
                ⏹ Desligar a câmera
              </button>
            </div>
          </>
        )}
      </section>
      <section className="rounded-xl bg-white p-4 shadow-sm">
        <p className="font-bold text-[#1e3a5f]">
          📋 Presentes hoje: {presentes} de {alunos.length}
        </p>
        <p className="mb-3 text-xs text-neutral-500">Toque no nome para corrigir à mão.</p>
        <div className="flex max-h-[520px] flex-col gap-1.5 overflow-y-auto">
          {alunos.map((a) => (
            <button
              key={a.id}
              type="button"
              disabled={salvando === a.id}
              onClick={() => alternar(a)}
              className="flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm"
              style={{ background: a.status === "presente" ? "#ecfdf5" : "#fff", borderColor: a.status === "presente" ? "#6ee7b7" : "#e5e7eb" }}
            >
              <span>{a.status === "presente" ? "✅" : a.status === "falta" ? "❌" : a.status === "justificada" ? "📝" : "⬜"}</span>
              <span className="flex-1 font-semibold text-[#2c3e50]">{a.nome}</span>
              {a.hora && a.status === "presente" && (
                <span className="text-[11px] text-neutral-400">
                  {new Date(a.hora).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}{" "}
                  {a.origem === "rosto" ? "📸" : a.origem === "qr" ? "📷" : "✋"}
                </span>
              )}
              {!a.temRosto && <span className="text-[10px] text-neutral-400">sem rosto</span>}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

// ------------------------------------------------------------------ CADASTRAR
function Cadastrar({ turmaId, alunos }: { turmaId: string; alunos: Aluno[] }) {
  const router = useRouter();
  const [aluno, setAluno] = useState<Aluno | null>(null);
  const [autorizou, setAutorizou] = useState(false);
  const [frente, setFrente] = useState(true);
  const ligada = !!aluno && autorizou;
  const { video, erro, pronta } = useCamera(ligada, frente);
  const [faceapi, setFaceapi] = useState<any>(null);
  const [fotos, setFotos] = useState<number[][]>([]);
  const [msg, setMsg] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const lado = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!ligada) return;
    carregarFaceApi()
      .then(setFaceapi)
      .catch(() => setMsg("Não consegui baixar o reconhecimento de rosto. Confira a internet."));
  }, [ligada]);

  function escolher(a: Aluno) {
    setAluno(a);
    setAutorizou(false);
    setFotos([]);
    setMsg("");
    setTimeout(() => lado.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  }

  async function tirarFoto() {
    if (!faceapi || !video.current || !aluno) return;
    setOcupado(true);
    setMsg("");
    try {
      const dets = await faceapi
        .detectAllFaces(video.current, new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.5 }))
        .withFaceLandmarks()
        .withFaceDescriptors();
      if (dets.length === 0) setMsg("Não achei o rosto. Olhe para a câmera, com o rosto todo aparecendo e boa luz.");
      else if (dets.length > 1) setMsg("Apareceu mais de um rosto. Deixe só o aluno na frente da câmera.");
      else {
        const nova = [...fotos, Array.from(dets[0].descriptor as Float32Array)];
        setFotos(nova);
        bip(true);
        if (nova.length < 3) setMsg(nova.length === 1 ? "Boa! Agora vire o rosto um pouquinho para um lado." : "Agora um pouquinho para o outro lado.");
        else {
          const r = await cadastrarRosto(turmaId, aluno.id, nova, true);
          if (r.ok) {
            setMsg(`✅ Rosto de ${aluno.nome} cadastrado!`);
            router.refresh();
            setTimeout(() => setAluno(null), 1500);
          } else {
            setMsg(r.erro);
            setFotos([]);
          }
        }
      }
    } catch {
      setMsg("Deu erro ao ler o rosto. Tente de novo.");
    }
    setOcupado(false);
  }

  async function apagar(a: Aluno) {
    if (!window.confirm(`Apagar o rosto de ${a.nome}? A chamada por rosto deixa de reconhecer esse aluno.`)) return;
    await apagarRosto(turmaId, a.id);
    router.refresh();
  }

  const comRosto = alunos.filter((a) => a.temRosto).length;
  return (
    <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
      <section className="rounded-xl bg-white p-4 shadow-sm">
        <p className="font-bold text-[#1e3a5f]">
          🙂 Rostos cadastrados: {comRosto} de {alunos.length}
        </p>
        <p className="mb-3 text-xs text-neutral-500">Escolha o aluno. Só cadastre quem tem a autorização dos responsáveis por escrito.</p>
        <div className="flex max-h-[520px] flex-col gap-1.5 overflow-y-auto">
          {alunos.map((a) => (
            <div
              key={a.id}
              className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm"
              style={{ background: aluno?.id === a.id ? "#eef2ff" : "#fff", borderColor: aluno?.id === a.id ? "#a5b4fc" : "#e5e7eb" }}
            >
              <button type="button" onClick={() => escolher(a)} className="flex-1 text-left font-semibold text-[#2c3e50]">
                {a.temRosto ? "🙂" : "⬜"} {a.nome}
              </button>
              {a.temRosto && (
                <button type="button" onClick={() => apagar(a)} className="text-xs font-bold text-red-600">
                  apagar
                </button>
              )}
            </div>
          ))}
        </div>
      </section>
      <div ref={lado} className="scroll-mt-4">
        {!aluno ? (
          <div className="rounded-xl bg-white p-8 text-center text-sm text-neutral-500 shadow-sm">
            <p className="text-5xl">👈</p>
            <p className="mt-2">Escolha um aluno na lista para cadastrar o rosto dele.</p>
          </div>
        ) : !autorizou ? (
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-lg font-bold text-[#1e3a5f]">{aluno.nome}</p>
            <p className="mb-3 mt-2 text-justify text-sm text-neutral-600">
              O rosto é um dado biométrico e, pela LGPD, o de menor de idade só pode ser usado com a autorização dos pais ou responsáveis. O sistema não guarda a
              foto: guarda só uma sequência de números que representa o rosto, e você pode apagar quando quiser.
            </p>
            <label className="flex items-start gap-2 rounded-xl border-2 border-amber-300 bg-amber-50 p-3 text-sm font-bold text-amber-900">
              <input type="checkbox" className="mt-1" onChange={(e) => setAutorizou(e.target.checked)} />
              Recebi a autorização por escrito dos responsáveis por {aluno.nome.split(" ")[0]} para usar o rosto na chamada.
            </label>
            <a href="/termo-autorizacao-rosto.pdf" target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm font-bold text-[#b7791f] hover:underline">
              📄 Imprimir o termo para os pais
            </a>
          </div>
        ) : (
          <>
            <TelaCamera video={video} erro={erro} pronta={pronta && !!faceapi} frente={frente} trocar={() => setFrente((f) => !f)}>
              {pronta && !faceapi && <p className="absolute inset-x-0 top-3 text-center font-bold text-white">🧠 Carregando o reconhecimento...</p>}
              <div className="absolute left-3 top-3 rounded-full bg-white/85 px-3 py-1 text-sm font-bold text-[#1e3a5f]">
                {aluno.nome.split(" ")[0]} · foto {Math.min(fotos.length + 1, 3)} de 3
              </div>
            </TelaCamera>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={!faceapi || !pronta || ocupado || fotos.length >= 3}
                onClick={tirarFoto}
                className="rounded-lg bg-[#1e3a5f] px-6 py-3 text-sm font-bold text-white hover:bg-[#162d4a] disabled:opacity-40"
              >
                📸 {ocupado ? "Lendo o rosto..." : `Tirar foto ${Math.min(fotos.length + 1, 3)} de 3`}
              </button>
              <button type="button" onClick={() => setAluno(null)} className="rounded-lg border border-neutral-300 px-4 py-2 text-sm font-semibold text-neutral-600">
                Cancelar
              </button>
            </div>
            {msg && <p className="mt-2 text-sm font-bold text-[#1e3a5f]">{msg}</p>}
          </>
        )}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ TELA
export default function RostoCliente({ turmaId, dia, hoje, alunos }: { turmaId: string; dia: string; hoje: string; alunos: Aluno[] }) {
  const [parte, setParte] = useState<"chamada" | "cadastrar">("chamada");
  return (
    <div className="mt-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="font-bold text-[#1e3a5f]">📅 {dia}</p>
        <div className="flex gap-2">
          {(
            [
              ["chamada", "📸 Chamada"],
              ["cadastrar", "🙂 Cadastrar rostos"],
            ] as const
          ).map(([k, rotulo]) => (
            <button
              key={k}
              type="button"
              onClick={() => setParte(k)}
              className={`rounded-lg px-4 py-2 text-sm font-bold ${parte === k ? "bg-[#f5a623] text-white shadow-sm" : "border border-neutral-300 bg-white text-[#1e3a5f]"}`}
            >
              {rotulo}
            </button>
          ))}
        </div>
      </div>
      {parte === "chamada" ? <Chamada turmaId={turmaId} alunos={alunos} hoje={hoje} /> : <Cadastrar turmaId={turmaId} alunos={alunos} />}
    </div>
  );
}
