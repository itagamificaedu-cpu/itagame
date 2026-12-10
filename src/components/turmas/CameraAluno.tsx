"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { fotoDoVideo } from "./fotoAluno";

export type ControleCamera = { tirar: () => string | null };

// Imagem ao vivo da câmera (webcam do notebook ou câmera do celular), com moldura redonda.
const CameraAluno = forwardRef<ControleCamera, { frontal?: boolean }>(function CameraAluno({ frontal = true }, ref) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [erro, setErro] = useState("");
  const [pronta, setPronta] = useState(false);

  useEffect(() => {
    let fluxo: MediaStream | null = null;
    let cancelado = false;
    setPronta(false);
    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: frontal ? "user" : "environment", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false })
      .then((s) => {
        if (cancelado) { s.getTracks().forEach((t) => t.stop()); return; }
        fluxo = s;
        if (videoRef.current) {
          videoRef.current.srcObject = s;
          videoRef.current.play().then(() => setPronta(true)).catch(() => setPronta(true));
        }
      })
      .catch(() => setErro("Não consegui abrir a câmera. Libere a câmera no navegador ou use Escolher arquivo."));
    if (!navigator.mediaDevices) setErro("Este navegador não abre a câmera. Use Escolher arquivo.");
    return () => {
      cancelado = true;
      fluxo?.getTracks().forEach((t) => t.stop());
    };
  }, [frontal]);

  useImperativeHandle(ref, () => ({
    tirar: () => (videoRef.current && pronta && videoRef.current.videoWidth ? fotoDoVideo(videoRef.current) : null),
  }), [pronta]);

  if (erro) return <div className="flex aspect-square w-full items-center justify-center rounded-2xl bg-neutral-100 p-6 text-center text-sm text-neutral-600">{erro}</div>;

  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-black">
      <video ref={videoRef} playsInline muted className={`h-full w-full object-cover ${frontal ? "-scale-x-100" : ""}`} />
      <div className="pointer-events-none absolute inset-[12%] rounded-full border-4 border-dashed border-white/70" />
      {!pronta && <p className="absolute inset-0 flex items-center justify-center text-sm text-white/80">Abrindo a câmera...</p>}
    </div>
  );
});

export default CameraAluno;
