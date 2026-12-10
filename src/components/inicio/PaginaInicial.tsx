import Link from "next/link";
import { PRECO_PRO_ANUAL, PRECO_PRO_MENSAL, PRECO_KIT_VITALICIO_BNCC } from "@/lib/mercadoPago";
import { FormularioInteresse } from "@/components/landing/FormularioInteresse";

// Página inicial no padrão visual da plataforma ITA (10/12/2026):
// azul-marinho #1e3a5f, dourado #f5a623, fundo #f0f4f8 e cartões com borda colorida.

const URL_SALA = "https://salaalunosconectados.itatecnologiaeducacional.tech";

const preco = (v: number) => v.toFixed(2).replace(".", ",");

const RECURSOS = [
  { icone: "✨", cor: "#1e3a5f", titulo: "Atividades com IA", texto: "Escolha o assunto e a série. Em menos de um minuto a atividade fica pronta, alinhada à BNCC e com gabarito." },
  { icone: "📡", cor: "#27ae60", titulo: "Sala ao vivo", texto: "Os alunos entram pelo celular com um código, respondem em tempo real e o ranking aparece no telão." },
  { icone: "✍️", cor: "#8e44ad", titulo: "Correção de redação", texto: "A IA avalia gramática, coerência, argumentação e repertório, com nota e comentário para cada aluno." },
  { icone: "🧮", cor: "#f5a623", titulo: "Geradores prontos", texto: "Mais de quinze geradores de matemática, palavras cruzadas, labirintos, caça-palavras e simulados." },
  { icone: "🎯", cor: "#e74c3c", titulo: "SPAECE e BNCC Computação", texto: "Simulados, resultados por habilidade e um curso completo de BNCC Computação com certificado." },
  { icone: "📄", cor: "#16a085", titulo: "Word, PDF e PowerPoint", texto: "Toda atividade sai pronta para imprimir ou projetar, sem precisar formatar nada." },
];

const PASSOS = [
  { n: "1", titulo: "Crie sua conta", texto: "Cadastro rápido, só com nome, e-mail e senha." },
  { n: "2", titulo: "Gere ou escolha a atividade", texto: "Use a IA, um gerador ou uma atividade já pronta." },
  { n: "3", titulo: "Aplique e acompanhe", texto: "Projete na sala, imprima ou abra ao vivo e veja os resultados." },
];

const PERGUNTAS = [
  { p: "Preciso saber mexer com tecnologia?", r: "Não. Se você usa um grupo de WhatsApp, consegue usar a plataforma. O aluno só precisa de um código para entrar." },
  { p: "Meus alunos precisam criar conta?", r: "Não. Na sala ao vivo o aluno entra só com o código. A área completa do aluno, com XP, ranking e jogos, fica na Sala Alunos Conectados." },
  { p: "Serve para escola pública?", r: "Sim. Funciona igual para a rede pública e a particular, com ou sem coordenação acompanhando." },
  { p: "O que vem na assinatura?", r: "Atividades ilimitadas, todos os tipos de jogo, sala ao vivo sem limite de alunos, correção de redação com IA e exportação em Word, PDF e PowerPoint." },
  { p: "Posso cancelar quando quiser?", r: "Pode. O plano mensal não tem fidelidade e o anual é pago uma vez, com renovação só se você quiser." },
];

function Logo({ claro = false }: { claro?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#f5a623] text-lg shadow-sm">🎓</span>
      <span className="leading-tight">
        <span className={`block text-[15px] font-extrabold tracking-tight ${claro ? "text-white" : "text-[#1e3a5f]"}`}>
          ItaGameficaEdu
        </span>
        <span className={`block text-[10px] font-semibold uppercase tracking-[0.18em] ${claro ? "text-white/60" : "text-[#1e3a5f]/60"}`}>
          ITA Tecnologia Educacional
        </span>
      </span>
    </span>
  );
}

// Miniatura do painel, para o visitante ver como é por dentro.
function MiniPainel() {
  const cartoes = [
    { r: "Atividades", v: "106", c: "#1e3a5f" },
    { r: "Salas ao vivo", v: "66", c: "#27ae60" },
    { r: "Turmas", v: "11", c: "#f5a623" },
  ];
  const blocos = ["#1e3a5f", "#27ae60", "#f5a623", "#8e44ad", "#c0392b", "#16a085"];
  return (
    <div className="overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-black/5">
      <div className="flex">
        <div className="hidden w-32 shrink-0 bg-[#1e3a5f] p-3 sm:block">
          <div className="mb-4 h-5 w-20 rounded bg-[#f5a623]/90" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className={`mb-2 h-3 rounded ${i === 0 ? "w-24 bg-[#f5a623]/70" : "w-20 bg-white/15"}`} />
          ))}
        </div>
        <div className="flex-1 bg-[#f0f4f8] p-4">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <p className="text-sm font-extrabold text-[#1e3a5f]">Dashboard</p>
              <p className="text-[10px] text-neutral-500">Bem-vindo, professor</p>
            </div>
            <span className="rounded-md bg-[#f5a623] px-2 py-1 text-[10px] font-bold text-white">✨ Gerar com IA</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {cartoes.map((c) => (
              <div key={c.r} className="rounded-lg border-l-4 bg-white p-2 shadow-sm" style={{ borderColor: c.c }}>
                <p className="text-[9px] font-semibold uppercase text-neutral-500">{c.r}</p>
                <p className="text-lg font-extrabold text-[#1e3a5f]">{c.v}</p>
              </div>
            ))}
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {blocos.map((cor) => (
              <div key={cor} className="h-7 rounded-md" style={{ background: cor }} />
            ))}
          </div>
          <div className="mt-2 rounded-lg bg-white p-2 shadow-sm">
            <div className="flex h-12 items-end gap-1.5">
              {[40, 65, 50, 80, 60, 90, 75].map((h, i) => (
                <div key={i} className="flex-1 rounded-t bg-[#1e3a5f]/80" style={{ height: `${h}%` }} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PaginaInicial() {
  return (
    <div className="bg-white text-[#2c3e50]">
      {/* Cabeçalho */}
      <header className="sticky top-0 z-40 border-b border-neutral-200/70 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
          <Link href="/"><Logo /></Link>
          <nav className="hidden items-center gap-7 text-sm font-semibold text-[#1e3a5f]/80 md:flex">
            <a href="#recursos" className="hover:text-[#1e3a5f]">Recursos</a>
            <a href="#como-funciona" className="hover:text-[#1e3a5f]">Como funciona</a>
            <a href="#alunos" className="hover:text-[#1e3a5f]">Área do aluno</a>
            <a href="#planos" className="hover:text-[#1e3a5f]">Planos</a>
            <a href="#duvidas" className="hover:text-[#1e3a5f]">Dúvidas</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/login" className="rounded-lg px-4 py-2 text-sm font-bold text-[#1e3a5f] hover:bg-[#1e3a5f]/5">
              Entrar
            </Link>
            <Link href="/cadastro" className="rounded-lg bg-[#f5a623] px-4 py-2 text-sm font-bold text-white shadow-sm hover:brightness-105">
              Criar conta
            </Link>
          </div>
        </div>
      </header>

      {/* Destaque principal */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#1e3a5f] via-[#1a3352] to-[#12263f]">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{ backgroundImage: "linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)", backgroundSize: "40px 40px" }}
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-6 py-20 lg:grid-cols-2 lg:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-white/90">
              <span className="h-2 w-2 rounded-full bg-[#27ae60]" /> IA e gamificação para a escola
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-tight text-white sm:text-5xl">
              Menos tempo preparando aula.{" "}
              <span className="text-[#f5a623]">Mais alunos participando.</span>
            </h1>
            <p className="mt-5 max-w-xl text-justify text-lg leading-relaxed text-white/75">
              Crie atividades com inteligência artificial, corrija redações, aplique desafios ao vivo e acompanhe
              cada turma em um só lugar. Feito por professores do Ceará para a sala de aula de verdade.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/cadastro" className="rounded-xl bg-[#f5a623] px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-black/20 hover:brightness-105">
                Começar agora
              </Link>
              <a href="#como-funciona" className="rounded-xl border border-white/25 px-6 py-3.5 text-sm font-bold text-white hover:bg-white/10">
                Ver como funciona
              </a>
            </div>
            <div className="mt-10 grid max-w-md grid-cols-3 gap-6 border-t border-white/10 pt-6">
              {[
                ["6", "tipos de atividade"],
                ["15+", "geradores prontos"],
                ["1 min", "para criar com IA"],
              ].map(([v, r]) => (
                <div key={r}>
                  <p className="text-2xl font-extrabold text-white">{v}</p>
                  <p className="text-xs text-white/60">{r}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="lg:pl-6">
            <MiniPainel />
          </div>
        </div>
      </section>

      {/* Recursos */}
      <section id="recursos" className="bg-[#f0f4f8] px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <p className="text-center text-xs font-bold uppercase tracking-[0.2em] text-[#f5a623]">Recursos</p>
          <h2 className="mt-2 text-center text-3xl font-extrabold text-[#1e3a5f]">Tudo o que o professor precisa, em um painel só</h2>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {RECURSOS.map((r) => (
              <div key={r.titulo} className="rounded-xl border-l-4 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md" style={{ borderColor: r.cor }}>
                <span className="flex h-11 w-11 items-center justify-center rounded-lg text-xl" style={{ background: `${r.cor}18` }}>
                  {r.icone}
                </span>
                <h3 className="mt-4 text-lg font-bold text-[#1e3a5f]">{r.titulo}</h3>
                <p className="mt-2 text-justify text-sm leading-relaxed text-neutral-600">{r.texto}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Como funciona */}
      <section id="como-funciona" className="px-6 py-20">
        <div className="mx-auto max-w-5xl">
          <p className="text-center text-xs font-bold uppercase tracking-[0.2em] text-[#f5a623]">Como funciona</p>
          <h2 className="mt-2 text-center text-3xl font-extrabold text-[#1e3a5f]">Em três passos a aula está pronta</h2>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {PASSOS.map((p) => (
              <div key={p.n} className="rounded-xl border border-neutral-200 p-6 text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#1e3a5f] text-lg font-extrabold text-[#f5a623]">
                  {p.n}
                </span>
                <h3 className="mt-4 font-bold text-[#1e3a5f]">{p.titulo}</h3>
                <p className="mt-2 text-sm text-neutral-600">{p.texto}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Área do aluno: ligação com a Sala Alunos Conectados */}
      <section id="alunos" className="px-6 pb-20">
        <div className="mx-auto grid max-w-6xl items-center gap-8 overflow-hidden rounded-2xl bg-gradient-to-r from-[#1e3a5f] to-[#24507f] p-8 text-white md:grid-cols-[1fr_auto] md:p-12">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#f5a623]">Área do aluno</p>
            <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">Sala Alunos Conectados</h2>
            <p className="mt-3 max-w-2xl text-justify text-white/75">
              O professor organiza tudo aqui. O aluno entra na Sala Alunos Conectados com o próprio código para jogar,
              ganhar XP, subir no ranking e participar das atividades da turma.
            </p>
          </div>
          <a href={URL_SALA} target="_blank" rel="noopener noreferrer" className="rounded-xl bg-white px-6 py-3.5 text-center text-sm font-bold text-[#1e3a5f] hover:bg-[#f5a623] hover:text-white">
            Entrar na Sala do aluno ↗
          </a>
        </div>
      </section>

      {/* Planos */}
      <section id="planos" className="bg-[#f0f4f8] px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <p className="text-center text-xs font-bold uppercase tracking-[0.2em] text-[#f5a623]">Planos</p>
          <h2 className="mt-2 text-center text-3xl font-extrabold text-[#1e3a5f]">Escolha como quer usar</h2>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              { nome: "Pro mensal", valor: preco(PRECO_PRO_MENSAL), per: "/mês", nota: "sem fidelidade", destaque: false, botao: "Assinar mensal" },
              { nome: "Pro anual", valor: preco(PRECO_PRO_ANUAL), per: "/ano", nota: "o melhor custo", destaque: true, botao: "Assinar anual" },
              { nome: "Kit BNCC Computação", valor: preco(PRECO_KIT_VITALICIO_BNCC), per: " único", nota: "pague uma vez, use sempre", destaque: false, botao: "Quero o kit" },
            ].map((pl) => (
              <div
                key={pl.nome}
                className={`relative rounded-2xl bg-white p-8 shadow-sm ${pl.destaque ? "ring-2 ring-[#f5a623] md:-translate-y-2 md:shadow-xl" : "ring-1 ring-neutral-200"}`}
              >
                {pl.destaque && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-[#f5a623] px-3 py-1 text-xs font-bold text-white">
                    Mais escolhido
                  </span>
                )}
                <p className="font-bold text-[#1e3a5f]">{pl.nome}</p>
                <p className="mt-3 text-4xl font-extrabold text-[#1e3a5f]">
                  <span className="text-lg align-top">R$ </span>{pl.valor}
                  <span className="text-base font-medium text-neutral-500">{pl.per}</span>
                </p>
                <p className="text-xs text-neutral-500">{pl.nota}</p>
                <ul className="mt-6 space-y-2 text-sm text-neutral-600">
                  {(pl.nome.startsWith("Kit")
                    ? ["Curso BNCC Computação de 80h com certificado", "Apostila completa", "Geradores de simulado sem limite", "Sem mensalidade"]
                    : ["Atividades ilimitadas com IA", "Sala ao vivo sem limite de alunos", "Correção de redação com IA", "Exportação em Word, PDF e PowerPoint"]
                  ).map((item) => (
                    <li key={item} className="flex gap-2"><span className="font-bold text-[#27ae60]">✓</span>{item}</li>
                  ))}
                </ul>
                <Link
                  href="/cadastro"
                  className={`mt-8 block rounded-xl py-3 text-center text-sm font-bold ${pl.destaque ? "bg-[#f5a623] text-white hover:brightness-105" : "bg-[#1e3a5f] text-white hover:bg-[#162d4a]"}`}
                >
                  {pl.botao}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Dúvidas */}
      <section id="duvidas" className="px-6 py-20">
        <div className="mx-auto max-w-3xl">
          <p className="text-center text-xs font-bold uppercase tracking-[0.2em] text-[#f5a623]">Dúvidas</p>
          <h2 className="mt-2 text-center text-3xl font-extrabold text-[#1e3a5f]">Perguntas frequentes</h2>
          <div className="mt-10 space-y-3">
            {PERGUNTAS.map((q, i) => (
              <details key={q.p} open={i === 0} className="group rounded-xl border border-neutral-200 bg-white px-5 py-4 open:border-[#1e3a5f]/30 open:shadow-sm">
                <summary className="flex cursor-pointer list-none items-center justify-between font-semibold text-[#1e3a5f]">
                  {q.p}
                  <span className="ml-4 text-xl text-[#f5a623] transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-justify text-sm leading-relaxed text-neutral-600">{q.r}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Chamada final */}
      <section className="px-6 pb-20">
        <div className="mx-auto max-w-4xl rounded-2xl bg-gradient-to-br from-[#1e3a5f] to-[#12263f] p-10 text-center text-white shadow-lg">
          <h2 className="text-3xl font-extrabold">Sua próxima aula pode ficar pronta hoje</h2>
          <p className="mt-3 text-white/80">Crie a conta e gere a primeira atividade em menos de um minuto.</p>
          <Link href="/cadastro" className="mt-7 inline-block rounded-xl bg-[#f5a623] px-8 py-3.5 text-sm font-bold hover:brightness-105">
            Criar minha conta
          </Link>
          <p className="mt-10 text-sm font-semibold text-white/80">É escola ou secretaria? Deixe seu contato e a gente fala com você.</p>
          <FormularioInteresse />
        </div>
      </section>

      {/* Rodapé */}
      <footer className="bg-[#1e3a5f] px-6 py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 md:flex-row">
          <Logo claro />
          <div className="flex flex-wrap justify-center gap-6 text-sm text-white/70">
            <Link href="/login" className="hover:text-white">Entrar</Link>
            <Link href="/cadastro" className="hover:text-white">Criar conta</Link>
            <a href={URL_SALA} className="hover:text-white">Sala do aluno</a>
            <a href="https://itatecnologiaeducacional.tech" className="hover:text-white">ITA Tecnologia Educacional</a>
          </div>
          <p className="text-xs text-white/50">© {new Date().getFullYear()} ITA Tecnologia Educacional · Itapipoca, CE</p>
        </div>
      </footer>
    </div>
  );
}
