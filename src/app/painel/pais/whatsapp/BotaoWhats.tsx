"use client";

import { useTransition } from "react";
import { marcarWhatsappEnviado } from "@/app/actions/pais";

export function BotaoWhats({ id, link }: { id: string; link: string }) {
  const [pendente, iniciar] = useTransition();
  return (
    <div className="flex gap-2">
      <a href={link} target="_blank" rel="noopener noreferrer" onClick={() => setTimeout(() => iniciar(async () => { await marcarWhatsappEnviado(id); }), 1500)} className="rounded-lg bg-[#16a34a] px-4 py-2 text-sm font-bold text-white">{pendente ? "…" : "📲 Mandar"}</a>
    </div>
  );
}
