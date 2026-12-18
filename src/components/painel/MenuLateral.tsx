"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { sair } from "@/app/actions/autenticacao";

// Menu lateral no padrão da plataforma ITA (10/12/2026): azul-marinho, item ativo em dourado.

export const URL_SALA_ALUNOS = "https://salaalunosconectados.itatecnologiaeducacional.tech";
// Abre a Sala já logado (login único, etapa 2 da unificação).
export const ABRIR_SALA = "/api/sala/abrir";

type Item = { href: string; rotulo: string; icone: string; externo?: boolean };
type Secao = { titulo: string; itens: Item[] };

function montarSecoes(papel: string): Secao[] {
  const secoes: Secao[] = [
    {
      titulo: "Principal",
      itens: [
        { href: "/painel", rotulo: "Dashboard", icone: "🏠" },
        { href: "/painel/turmas", rotulo: "Turmas e alunos", icone: "👥" },
        { href: "/painel/presenca", rotulo: "Presença", icone: "✅" },
        { href: "/painel/registro-aula", rotulo: "Registro da aula", icone: "📒" },
        { href: "/painel/pais", rotulo: "Boletim e Pais", icone: "👨‍👩‍👧" },
        { href: "/painel/sala-maker", rotulo: "Sala Maker", icone: "🔧" },
        { href: "/painel/atividades", rotulo: "Minhas atividades", icone: "📚" },
      ],
    },
    {
      titulo: "Criar com IA",
      itens: [
        { href: "/painel/atividades/nova", rotulo: "Gerar atividade", icone: "✨" },
        { href: "/painel/redacoes", rotulo: "Corrigir redação", icone: "✍️" },
        { href: "/painel/geradores", rotulo: "Geradores", icone: "🧮" },
      ],
    },
    {
      titulo: "Atividades ao vivo",
      itens: [
        // Etapa 6 (10/12/2026): jogos, gincana, cabo de guerra, loja e trilhas do aluno
        // ficam só na Sala. As telas antigas do ItaGame continuam no ar pelo endereço, sem menu.
        { href: ABRIR_SALA, rotulo: "Jogos, gincana e quiz na Sala", icone: "🎮", externo: true },
      ],
    },
    {
      titulo: "Avaliação e formação",
      itens: [
        // Trazidos do ITA em 10/12/2026 (o Corretor continua no PythonAnywhere).
        { href: "/painel/corretor", rotulo: "Resultados do Corretor", icone: "📋" },
        { href: "/painel/desempenho", rotulo: "Desempenho acadêmico", icone: "📊" },
        { href: "https://correcaoonlineita.pythonanywhere.com", rotulo: "Corretor de Provas", icone: "📝", externo: true },
        { href: "/painel/spaece", rotulo: "SPAECE 9º ano", icone: "🟩" },
        { href: "/painel/bncc-computacao", rotulo: "BNCC Computação", icone: "🎯" },
        { href: "/formacao-ia", rotulo: "Formação em IA", icone: "🎓" },
      ],
    },
    {
      titulo: "Alunos",
      itens: [{ href: ABRIR_SALA, rotulo: "Sala Alunos Conectados", icone: "🚀", externo: true }],
    },
  ];

  if (papel === "escola_admin") {
    secoes.push({ titulo: "Escola", itens: [{ href: "/painel/escola", rotulo: "Painel da escola", icone: "🏫" }] });
  }
  if (papel === "ita_owner") {
    secoes.push({
      titulo: "Administração",
      itens: [
        { href: "/painel/admin/escolas", rotulo: "Escolas", icone: "🏫" },
        { href: "/painel/admin/usuarios", rotulo: "Usuários", icone: "🔑" },
        { href: "/painel/admin/leads", rotulo: "Leads", icone: "💼" },
        { href: "/painel/admin/formacao-ia", rotulo: "Inscritos Formação IA", icone: "📋" },
        { href: "/painel/admin/aula-aberta", rotulo: "Inscritos Aula Aberta", icone: "🚀" },
      ],
    });
  }
  secoes.push({ titulo: "Conta", itens: [{ href: "/painel/assinatura", rotulo: "Minha assinatura", icone: "💳" }] });
  return secoes;
}

export function MenuLateral({
  nome,
  papel,
  proAtivo,
}: {
  nome: string;
  papel: string;
  proAtivo: boolean;
}) {
  const caminho = usePathname();
  const [aberto, setAberto] = useState(false);
  const secoes = montarSecoes(papel);
  const ativo = (href: string) => (href === "/painel" ? caminho === "/painel" : caminho.startsWith(href));
  const iniciais = nome.replace(/\(.*?\)/g, "").trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
  const rotuloPapel =
    papel === "ita_owner" ? "Administrador" : papel === "escola_admin" ? "Coordenação" : "Professor";

  return (
    <>
      {/* Barra de cima no celular */}
      <div className="fixed inset-x-0 top-0 z-50 flex h-14 print:hidden items-center justify-between bg-[#1e3a5f] px-4 text-white shadow-md lg:hidden">
        <span className="flex items-center gap-2 font-extrabold">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#f5a623]">🎓</span>
          ItaGameficaEdu
        </span>
        <button onClick={() => setAberto(!aberto)} className="rounded-lg px-3 py-1 text-2xl" aria-label="Abrir menu">
          {aberto ? "✕" : "☰"}
        </button>
      </div>
      {aberto && <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setAberto(false)} />}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 print:hidden flex-col bg-[#1e3a5f] text-white transition-transform lg:translate-x-0 ${
          aberto ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <Link href="/painel" className="flex items-center gap-3 px-5 py-5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f5a623] text-xl shadow">🎓</span>
          <span className="leading-tight">
            <span className="block text-[15px] font-extrabold">ItaGameficaEdu</span>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-white/55">ITA Tecnologia Educacional</span>
          </span>
        </Link>

        <div className="mx-4 mb-3 flex items-center gap-3 rounded-xl bg-white/[0.07] px-3 py-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f5a623] text-sm font-bold">{iniciais}</span>
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block truncate text-sm font-semibold">{nome}</span>
            <span className="block text-[11px] text-white/55">{rotuloPapel}</span>
          </span>
          <Link
            href="/painel/assinatura"
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${proAtivo ? "bg-[#f5a623] text-white" : "bg-white/15 text-white/80"}`}
          >
            {proAtivo ? "PRO" : "GRÁTIS"}
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 pb-4">
          {secoes.map((secao) => (
            <div key={secao.titulo} className="mt-3">
              <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-white/40">{secao.titulo}</p>
              {secao.itens.map((item) =>
                item.externo ? (
                  <a
                    key={item.href}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-white/80 hover:bg-white/10 hover:text-white"
                  >
                    <span className="w-5 text-center">{item.icone}</span>
                    <span className="flex-1">{item.rotulo}</span>
                    <span className="text-xs text-white/40">↗</span>
                  </a>
                ) : (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setAberto(false)}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${
                      ativo(item.href)
                        ? "bg-[#f5a623] font-semibold text-white shadow"
                        : "text-white/80 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <span className="w-5 text-center">{item.icone}</span>
                    {item.rotulo}
                  </Link>
                )
              )}
            </div>
          ))}
        </nav>

        <form action={sair} className="border-t border-white/10 p-3">
          <button type="submit" className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-white/70 hover:bg-white/10 hover:text-white">
            <span className="w-5 text-center">🚪</span> Sair do sistema
          </button>
        </form>
      </aside>
    </>
  );
}
