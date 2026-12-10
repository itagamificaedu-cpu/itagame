import QRCode from "qrcode";

// Carteirinha do aluno (10/12/2026), no mesmo modelo da plataforma ITA.
// O QR guarda o código do aluno na Sala Alunos Conectados (DAC-...), que é o
// mesmo código lido pelo Scanner de Presença do ItaGame.

export type DadosCarteirinha = {
  nome: string;
  foto?: string | null;
  codigo: string | null;
  turma: string;
  serie: string;
  escola: string;
  ano: number;
};

export async function qrDoCodigo(codigo: string | null) {
  if (!codigo) return null;
  return QRCode.toDataURL(codigo, { width: 260, margin: 1, color: { dark: "#1e3a5f", light: "#ffffff" } });
}

function iniciais(nome: string) {
  const p = nome.trim().split(/\s+/);
  return ((p[0]?.[0] ?? "") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
}

export default async function Carteirinha({ dados }: { dados: DadosCarteirinha }) {
  const qr = await qrDoCodigo(dados.codigo);
  return (
    <div
      className="carteirinha flex flex-col overflow-hidden rounded-[4mm] border-2 border-[#1e3a5f] bg-white shadow-lg print:shadow-none"
      style={{ width: "60mm", height: "90mm", breakInside: "avoid", WebkitPrintColorAdjust: "exact", printColorAdjust: "exact" }}
    >
      <div className="flex items-center justify-between bg-[#1e3a5f] px-[3mm] py-[2mm] text-white">
        <div className="min-w-0">
          <p className="truncate text-[9pt] font-extrabold uppercase leading-tight text-[#f5a623]">{dados.escola}</p>
          <p className="text-[5pt] font-bold uppercase tracking-wider text-white/80">Inovação e tecnologia</p>
        </div>
        <div className="border-l border-white/30 pl-[2mm] text-right">
          <p className="text-[4.5pt] font-bold uppercase tracking-wider text-white/80">ID estudantil</p>
          <p className="text-[9pt] font-extrabold leading-none text-[#f5a623]">{dados.ano}</p>
        </div>
      </div>

      <div className="flex flex-1 flex-col items-center px-[3mm] pt-[2.5mm] text-center">
        <div className="flex h-[15mm] w-[15mm] items-center justify-center overflow-hidden rounded-full border-2 border-[#1e3a5f] bg-[#eef2f8] text-[12pt] font-extrabold text-[#1e3a5f]">
          {dados.foto ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={dados.foto} alt="" className="h-full w-full object-cover" />
          ) : iniciais(dados.nome)}
        </div>
        <p className="mt-[1.5mm] line-clamp-2 text-[7.5pt] font-extrabold uppercase leading-tight text-black">{dados.nome}</p>
        <p className="mt-[1mm] font-mono text-[8pt] font-bold tracking-[0.15em] text-[#1e3a5f]">{dados.codigo ?? "SEM CÓDIGO"}</p>
        <p className="text-[5.5pt] font-bold uppercase text-neutral-700">{dados.serie} • Turma {dados.turma}</p>
        <div className="my-[1.5mm] h-px w-full bg-neutral-200" />
        {qr ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={qr} alt="QR da presença" className="h-[22mm] w-[22mm] rounded border border-[#1e3a5f] p-[0.5mm]" />
        ) : (
          <div className="flex h-[22mm] w-[22mm] items-center justify-center rounded border border-dashed border-neutral-400 text-[5pt] text-neutral-500">
            Aluno ainda sem código na Sala
          </div>
        )}
        <p className="mt-[0.8mm] text-[5pt] font-bold text-neutral-600">Escaneie para registrar presença</p>
        <div className="mb-[2mm] mt-auto w-full rounded-[1.5mm] border border-[#f5a623] bg-[#fffbeb] px-[1.5mm] py-[1mm] text-left">
          <p className="text-[5pt] font-extrabold uppercase text-[#1e3a5f]">🎮 Acesse a Sala Alunos Conectados</p>
          <p className="break-all text-[4.5pt] leading-tight text-neutral-700">salaalunosconectados.itatecnologiaeducacional.tech</p>
        </div>
      </div>
    </div>
  );
}
