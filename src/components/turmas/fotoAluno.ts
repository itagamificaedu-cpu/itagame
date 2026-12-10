// Ajuda do navegador para as fotos dos alunos (10/12/2026):
// recorta o centro da imagem em quadrado e devolve um JPEG pequeno em data URL.

export const LADO_FOTO = 360;

export function recortarParaJpeg(origem: CanvasImageSource, largura: number, altura: number): string {
  const lado = Math.min(largura, altura);
  const canvas = document.createElement("canvas");
  canvas.width = LADO_FOTO;
  canvas.height = LADO_FOTO;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(origem, (largura - lado) / 2, (altura - lado) / 2, lado, lado, 0, 0, LADO_FOTO, LADO_FOTO);
  return canvas.toDataURL("image/jpeg", 0.82);
}

export function fotoDoVideo(video: HTMLVideoElement): string {
  return recortarParaJpeg(video, video.videoWidth, video.videoHeight);
}

export function fotoDoArquivo(arquivo: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(arquivo);
    const img = new Image();
    img.onload = () => {
      try {
        resolve(recortarParaJpeg(img, img.naturalWidth, img.naturalHeight));
      } catch (e) {
        reject(e);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Não consegui abrir essa imagem."));
    };
    img.src = url;
  });
}

export function iniciaisDe(nome: string) {
  const p = nome.trim().split(/\s+/);
  return ((p[0]?.[0] ?? "") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
}
