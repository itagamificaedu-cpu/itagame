"use client";

import { usePathname } from "next/navigation";
import { MenuLateral } from "@/components/painel/MenuLateral";

// Moldura de todas as telas do /painel (10/12/2026): menu lateral do padrão ITA à esquerda.
// Telas que vão para o telão (jogo ao vivo, placar, pódio, Cabo de Guerra) ficam
// em tela cheia, sem o menu. Na impressão o menu some.

function ehTelaCheia(caminho: string) {
  return (
    caminho.startsWith("/painel/salas/") ||
    caminho.startsWith("/painel/cabo-de-guerra/") ||
    caminho === "/painel/cabo-de-guerra" ||
    /^\/painel\/jogos\/[^/]+/.test(caminho) ||
    (/^\/painel\/cabo-de-guerra-online\/[^/]+/.test(caminho) && !caminho.endsWith("/nova")) ||
    /^\/painel\/gincana\/[^/]+\/podio/.test(caminho)
  );
}

export function ConchaPainel({
  nome,
  papel,
  proAtivo,
  semMenu = false,
  children,
}: {
  nome: string;
  papel: string;
  proAtivo: boolean;
  semMenu?: boolean;
  children: React.ReactNode;
}) {
  const caminho = usePathname();
  if (semMenu || ehTelaCheia(caminho)) return <>{children}</>;

  return (
    <>
      <MenuLateral nome={nome} papel={papel} proAtivo={proAtivo} />
      <div className="concha-painel min-h-screen bg-[#f0f4f8] pt-14 lg:pl-64 lg:pt-0 print:bg-white print:p-0">{children}</div>
    </>
  );
}
