import Link from "next/link";
import { exigirAssinaturaAtiva, getUsuarioAtual } from "@/lib/acessoDados";
import { prisma } from "@/lib/prisma";
import { MenuLateral, URL_SALA_ALUNOS } from "@/components/painel/MenuLateral";

// Dashboard no padrão visual da plataforma ITA (10/12/2026):
// menu lateral azul-marinho, cartões de número com borda colorida e atalhos coloridos.

const RESUMO_TIPO: Record<string, { rotulo: string; icone: string }> = {
  quiz: { rotulo: "Quiz", icone: "❓" },
  verdadeiro_falso: { rotulo: "Verdadeiro ou falso", icone: "⚖️" },
  completar_frase: { rotulo: "Completar frase", icone: "✏️" },
  caca_palavras: { rotulo: "Caça-palavras", icone: "🔤" },
  associar_colunas: { rotulo: "Associar colunas", icone: "🔗" },
  apresentacao: { rotulo: "Apresentação", icone: "📽️" },
};

const ATALHOS = [
  { href: "/painel/turmas", rotulo: "Turmas", icone: "👥", cor: "#1e3a5f" },
  { href: "/painel/atividades/nova", rotulo: "Gerar com IA", icone: "✨", cor: "#27ae60" },
  { href: "/painel/redacoes/nova", rotulo: "Corrigir redação", icone: "✍️", cor: "#f39c12" },
  { href: "/painel/geradores", rotulo: "Geradores", icone: "🧮", cor: "#8e44ad" },
  { href: "/painel/jogos", rotulo: "Jogos", icone: "🎮", cor: "#d35400" },
  { href: "/painel/gincana", rotulo: "Gincana", icone: "🏆", cor: "#2c3e8f" },
  { href: "/painel/cabo-de-guerra", rotulo: "Cabo de Guerra", icone: "🪢", cor: "#9b59b6" },
  { href: "/painel/trilhas", rotulo: "Trilhas", icone: "🧭", cor: "#16a085" },
  { href: "/painel/spaece", rotulo: "SPAECE", icone: "🟩", cor: "#c0392b" },
  { href: "/painel/bncc-computacao", rotulo: "BNCC Computação", icone: "🎯", cor: "#6d28d9" },
  { href: "/painel/loja", rotulo: "Loja", icone: "💰", cor: "#b7791f" },
  { href: "/formacao-ia", rotulo: "Formação em IA", icone: "🎓", cor: "#0f766e" },
];

export default async function PaginaPainel() {
  await exigirAssinaturaAtiva();
  const usuario = await getUsuarioAtual();

  const [atividadesRecentes, totalAtividades, totalSalas, totalRedacoes, totalTurmas, assinatura] =
    usuario
      ? await Promise.all([
          prisma.atividade.findMany({
            where: { professorId: usuario.id },
            orderBy: { criadaEm: "desc" },
            take: 5,
          }),
          prisma.atividade.count({ where: { professorId: usuario.id } }),
          prisma.salaAoVivo.count({ where: { atividade: { professorId: usuario.id } } }),
          prisma.correcaoRedacao.count({ where: { professorId: usuario.id } }),
          prisma.turma.count({ where: { professorId: usuario.id } }),
          prisma.assinatura.findUnique({ where: { professorId: usuario.id } }),
        ])
      : [[], 0, 0, 0, 0, null];

  const proAtivo =
    assinatura?.plano === "pro" && assinatura.status === "ativa" && assinatura.validade! > new Date();

  const nome = usuario?.nome ?? "Professor";
  const primeiroNome = nome.replace(/\(.*?\)/g, "").trim().split(/\s+/)[0];
  const hoje = new Date().toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "America/Fortaleza",
  });
  const hojeTexto = hoje.charAt(0).toUpperCase() + hoje.slice(1);

  const numeros = [
    { rotulo: "Atividades criadas", valor: totalAtividades, icone: "📚", cor: "#1e3a5f", href: "/painel/atividades" },
    { rotulo: "Salas ao vivo", valor: totalSalas, icone: "📡", cor: "#27ae60", href: "/painel/atividades" },
    { rotulo: "Redações corrigidas", valor: totalRedacoes, icone: "✍️", cor: "#e74c3c", href: "/painel/redacoes" },
    { rotulo: "Turmas", valor: totalTurmas, icone: "👥", cor: "#f5a623", href: "/painel/turmas" },
  ];

  return (
    <div className="min-h-screen bg-[#f0f4f8] text-[#2c3e50]">
      <MenuLateral nome={nome} papel={usuario?.papel ?? "professor"} proAtivo={proAtivo} />

      <main className="px-4 pb-12 pt-20 sm:px-8 lg:ml-64 lg:pt-8">
        {/* Topo */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-[#1e3a5f]">Dashboard</h1>
            <p className="text-sm text-neutral-500">
              Bem-vindo, {primeiroNome} · {hojeTexto}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/painel/turmas/nova"
              className="rounded-lg bg-[#1e3a5f] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#162d4a]"
            >
              👥 Nova turma
            </Link>
            <Link
              href="/painel/atividades/nova"
              className="rounded-lg bg-[#f5a623] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:brightness-105"
            >
              ✨ Gerar atividade com IA
            </Link>
          </div>
        </div>

        {/* Números */}
        <div className="mt-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
          {numeros.map((n) => (
            <Link
              key={n.rotulo}
              href={n.href}
              className="flex items-center justify-between rounded-xl border-l-4 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              style={{ borderColor: n.cor }}
            >
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">{n.rotulo}</p>
                <p className="mt-1 text-3xl font-extrabold text-[#1e3a5f]">{n.valor}</p>
              </div>
              <span className="flex h-12 w-12 items-center justify-center rounded-xl text-2xl" style={{ background: `${n.cor}1a` }}>
                {n.icone}
              </span>
            </Link>
          ))}
        </div>

        {/* Atalhos coloridos */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {ATALHOS.map((a) => (
            <Link
              key={a.href}
              href={a.href}
              className="flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md hover:brightness-110"
              style={{ background: a.cor }}
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 text-base">{a.icone}</span>
              {a.rotulo}
            </Link>
          ))}
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-3">
          {/* Atividades recentes */}
          <section className="rounded-xl bg-white p-6 shadow-sm xl:col-span-2">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-[#1e3a5f]">Atividades recentes</h2>
              <Link href="/painel/atividades" className="text-sm font-semibold text-[#f39c12] hover:underline">
                Ver todas →
              </Link>
            </div>

            {atividadesRecentes.length === 0 ? (
              <div className="mt-6 rounded-xl border border-dashed border-neutral-300 p-8 text-center">
                <p className="text-3xl">✨</p>
                <p className="mt-2 text-sm font-semibold text-neutral-700">Você ainda não gerou nenhuma atividade</p>
                <p className="mt-1 text-sm text-neutral-500">Crie a primeira em menos de um minuto.</p>
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-neutral-100">
                {atividadesRecentes.map((atividade) => {
                  const info = RESUMO_TIPO[atividade.tipo] ?? { rotulo: atividade.tipo, icone: "📄" };
                  return (
                    <li key={atividade.id}>
                      <Link
                        href={`/painel/atividades/${atividade.id}`}
                        className="-mx-2 flex items-center gap-4 rounded-lg px-2 py-3 transition hover:bg-[#f0f4f8]"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#1e3a5f]/10 text-lg">
                          {info.icone}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold text-[#1e3a5f]">{atividade.tema}</span>
                          <span className="block text-sm text-neutral-500">
                            {atividade.disciplina} · {atividade.serie}
                          </span>
                        </span>
                        <span className="hidden rounded-full bg-[#f0f4f8] px-2.5 py-1 text-xs font-semibold text-neutral-600 sm:inline">
                          {info.rotulo}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <div className="space-y-6">
            {/* Área do aluno */}
            <section className="overflow-hidden rounded-xl bg-gradient-to-br from-[#1e3a5f] to-[#24507f] p-6 text-white shadow-sm">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#f5a623]">Área do aluno</p>
              <h2 className="mt-1 text-lg font-extrabold">Sala Alunos Conectados</h2>
              <p className="mt-2 text-justify text-sm text-white/75">
                Onde os alunos jogam, ganham XP e acompanham o ranking da turma.
              </p>
              <a
                href={URL_SALA_ALUNOS}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-block rounded-lg bg-[#f5a623] px-4 py-2 text-sm font-bold text-white hover:brightness-105"
              >
                Abrir a Sala ↗
              </a>
            </section>

            {/* Plano */}
            <section className="rounded-xl border-l-4 bg-white p-6 shadow-sm" style={{ borderColor: proAtivo ? "#27ae60" : "#f5a623" }}>
              <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">Seu plano</p>
              <p className="mt-1 text-lg font-extrabold text-[#1e3a5f]">{proAtivo ? "👑 Pro ativo" : "Plano gratuito"}</p>
              {proAtivo && assinatura?.validade && (
                <p className="text-sm text-neutral-500">
                  Válido até {assinatura.validade.toLocaleDateString("pt-BR", { timeZone: "America/Fortaleza" })}
                </p>
              )}
              <Link href="/painel/assinatura" className="mt-3 inline-block text-sm font-semibold text-[#f39c12] hover:underline">
                {proAtivo ? "Ver assinatura →" : "Conhecer o Pro →"}
              </Link>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
