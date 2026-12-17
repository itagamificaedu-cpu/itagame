import type { Metadata } from "next";
import { FormularioAulaAberta } from "./FormularioAulaAberta";

export const metadata: Metadata = {
  title: "Aula aberta: Faça seu primeiro app com IA hoje | ITA Tecnologia Educacional",
  description:
    "Aula aberta e gratuita em Itapipoca: em 3 horas você cria, com inteligência artificial, o app de pedidos do seu negócio e sai com ele publicado na internet.",
  openGraph: {
    title: "Faça seu primeiro app com IA hoje · Aula aberta e gratuita",
    description: "Sem saber programar: o cliente escolhe e o pedido chega pronto no seu WhatsApp.",
    images: ["/aula-aberta/capa.jpg"],
  },
};

const LEVA = [
  { icone: "📱", titulo: "Um app do seu negócio", texto: "Catálogo com seus produtos e preços, que soma o total sozinho e funciona no celular." },
  { icone: "💬", titulo: "Pedido direto no WhatsApp", texto: "O cliente escolhe, toca no botão e o pedido chega pronto no seu WhatsApp, com o total." },
  { icone: "🌐", titulo: "Publicado na internet", texto: "Você sai da aula com o link do app para mandar aos clientes e um QR code para o balcão." },
];

const PASSOS = [
  { n: "1", titulo: "Você conta o que quer", texto: "Escolhe o negócio, escreve os produtos e os preços numa ficha simples." },
  { n: "2", titulo: "A IA escreve o código", texto: "Com um pedido bem feito, a inteligência artificial cria o app inteiro em segundos." },
  { n: "3", titulo: "Você testa e melhora", texto: "Confere a conta, pede ajustes e faz um pedido para o seu próprio WhatsApp." },
  { n: "4", titulo: "Publica e compartilha", texto: "Coloca o app na internet de graça e já sai com o link funcionando." },
];

const PARA_QUEM = [
  "Quem tem um negócio e ainda anota pedido no caderno",
  "Quem trabalha e quer aprender a usar a IA a seu favor",
  "Professores e estudantes curiosos com tecnologia",
];

const PERGUNTAS = [
  { p: "A aula é paga?", r: "Não. A aula aberta é gratuita. Você só precisa se inscrever para garantir a vaga." },
  { p: "Preciso saber programar?", r: "Não. A inteligência artificial escreve o código. Você aprende a pedir do jeito certo, testar e corrigir." },
  { p: "O que preciso saber antes?", r: "Usar o computador no dia a dia e entrar no seu e-mail. O e-mail serve para criar a conta grátis onde o app fica publicado." },
  { p: "Quando e onde vai ser?", r: "A data, o horário e o local são enviados pelo WhatsApp para quem se inscreve. As vagas são limitadas." },
  { p: "E depois da aula?", r: "Quem quiser ir além pode fazer o curso Full Stack com IA da ITA, onde o app ganha banco de dados, login, painel e segurança." },
];

export default function PaginaAulaAberta() {
  return (
    <main className="min-h-screen bg-[#F4F6F9] text-[#1D2733]">
      {/* topo */}
      <section className="relative overflow-hidden bg-[#12263F] px-6 pb-16 pt-10 text-white">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{ backgroundImage: "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)", backgroundSize: "48px 48px" }}
        />
        <div className="relative mx-auto grid max-w-5xl items-center gap-10 md:grid-cols-[1.25fr_1fr]">
          <div>
            <p className="text-xs font-bold tracking-[0.3em] text-[#F5A623]">ITA TECNOLOGIA EDUCACIONAL</p>
            <span className="mt-6 inline-block rounded-full bg-[#F5A623] px-4 py-1.5 text-sm font-extrabold text-[#12263F]">
              Aula aberta e gratuita · 3 horas
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-tight sm:text-5xl">
              Faça seu primeiro <span className="text-[#F5A623]">app com IA</span> hoje
            </h1>
            <p className="mt-5 text-justify text-lg text-[#B9C7D8]">
              Você não precisa saber programar. Em três horas, com a ajuda da inteligência artificial, você cria o app de
              pedidos do seu negócio, testa no celular e sai com ele publicado na internet.
            </p>
            <a
              href="#inscricao"
              className="mt-8 inline-block rounded-2xl bg-[#F5A623] px-8 py-4 text-lg font-extrabold text-[#12263F] shadow-lg transition hover:brightness-105"
            >
              Quero minha vaga gratuita
            </a>
            <p className="mt-3 text-sm text-[#8FA3BB]">Vagas limitadas · em Itapipoca</p>
          </div>
          <div className="mx-auto w-60 rounded-[2.5rem] bg-black p-3 shadow-2xl sm:w-64">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/aula-aberta/app-celular.jpg" alt="App de pedidos do Cantinho do Açaí aberto no celular" className="w-full rounded-[2rem]" />
          </div>
        </div>
      </section>

      {/* o que leva */}
      <section className="mx-auto max-w-5xl px-6 py-14">
        <h2 className="text-center text-3xl font-extrabold text-[#1E3A5F]">O que você leva para casa</h2>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {LEVA.map((i) => (
            <div key={i.titulo} className="rounded-2xl border-t-4 border-[#F5A623] bg-white p-6 shadow-sm">
              <p className="text-3xl">{i.icone}</p>
              <p className="mt-3 text-lg font-bold text-[#1E3A5F]">{i.titulo}</p>
              <p className="mt-2 text-justify text-neutral-600">{i.texto}</p>
            </div>
          ))}
        </div>
      </section>

      {/* vídeo + passos */}
      <section className="bg-white px-6 py-14">
        <div className="mx-auto grid max-w-5xl items-center gap-10 md:grid-cols-[1fr_1.3fr]">
          <video
            src="/aula-aberta/reels.mp4"
            poster="/aula-aberta/capa.jpg"
            controls
            playsInline
            preload="none"
            className="mx-auto w-full max-w-xs rounded-3xl shadow-xl"
          />
          <div>
            <h2 className="text-3xl font-extrabold text-[#1E3A5F]">Como é a aula</h2>
            <p className="mt-3 text-justify text-neutral-600">
              Mão na massa do começo ao fim. Cada pessoa faz o próprio app, com o professor ao lado para ajudar.
            </p>
            <div className="mt-6 space-y-4">
              {PASSOS.map((p) => (
                <div key={p.n} className="flex gap-4">
                  <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-[#1E3A5F] text-lg font-extrabold text-white">
                    {p.n}
                  </span>
                  <div>
                    <p className="font-bold text-[#1E3A5F]">{p.titulo}</p>
                    <p className="text-justify text-neutral-600">{p.texto}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* para quem + inscrição */}
      <section id="inscricao" className="bg-[#12263F] px-6 py-16 text-white">
        <div className="mx-auto grid max-w-5xl gap-10 md:grid-cols-2">
          <div>
            <h2 className="text-3xl font-extrabold">
              Garanta sua vaga <span className="text-[#F5A623]">gratuita</span>
            </h2>
            <p className="mt-4 text-justify text-[#B9C7D8]">
              Preencha seus dados e a ITA chama você no WhatsApp com a data, o horário e o local da aula.
            </p>
            <p className="mt-8 font-bold text-[#F5A623]">Para quem é</p>
            <ul className="mt-3 space-y-3">
              {PARA_QUEM.map((t) => (
                <li key={t} className="flex gap-3 text-[#D6E2F0]">
                  <span className="text-[#25D366]">✔</span>
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <FormularioAulaAberta />
        </div>
      </section>

      {/* perguntas */}
      <section className="mx-auto max-w-3xl px-6 py-14">
        <h2 className="text-center text-3xl font-extrabold text-[#1E3A5F]">Perguntas frequentes</h2>
        <div className="mt-8 space-y-3">
          {PERGUNTAS.map((i) => (
            <details key={i.p} className="rounded-2xl bg-white p-5 shadow-sm">
              <summary className="cursor-pointer font-bold text-[#1E3A5F]">{i.p}</summary>
              <p className="mt-2 text-justify text-neutral-600">{i.r}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="border-t border-neutral-200 px-6 py-8 text-center text-sm text-neutral-500">
        ITA Tecnologia Educacional · Prof. Genezio · Itapipoca, Ceará
      </footer>
    </main>
  );
}
