"use client";

import { useActionState } from "react";
import Link from "next/link";
import { cadastrarEscola } from "@/app/actions/cadastroEscola";

// Cadastro da escola pela própria coordenação (etapa 7, 10/12/2026).
export default function PaginaCadastroEscola() {
  const [estado, action, pendente] = useActionState(cadastrarEscola, undefined);
  const erro = (campo: string) => estado?.erros?.[campo]?.[0];
  const campo = "mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm focus:border-[#1e3a5f] focus:outline-none focus:ring-1 focus:ring-[#1e3a5f]";

  return (
    <main className="min-h-screen bg-[#f0f4f8] px-4 py-10">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-2xl bg-white shadow-xl lg:grid-cols-2">
        <div className="bg-gradient-to-br from-[#1e3a5f] to-[#12263f] p-8 text-white sm:p-10">
          <Link href="/" className="text-sm font-bold tracking-widest text-[#f5a623]">ITA TECNOLOGIA EDUCACIONAL</Link>
          <h1 className="mt-6 text-3xl font-extrabold leading-tight">Cadastre a sua escola</h1>
          <p className="mt-3 text-justify text-sm text-white/80">
            A coordenação cria a conta da escola, convida os professores e cadastra as turmas. Os alunos jogam e fazem as
            atividades na Sala Alunos Conectados, cada escola separada das outras.
          </p>
          <ul className="mt-6 space-y-3 text-sm">
            <li>🏫 Um painel para a coordenação acompanhar todos os professores</li>
            <li>✨ Atividades, provas e correção de redação com inteligência artificial</li>
            <li>✅ Presença com carteirinha e QR code</li>
            <li>🎮 Jogos, ranking e XP para os alunos na Sala</li>
          </ul>
          <div className="mt-8 rounded-xl bg-white/10 p-4 text-sm text-white/85">
            <b className="text-[#f5a623]">Como funciona a ativação:</b> depois do cadastro, a equipe da ITA fala com você pelo
            WhatsApp, combina o plano da escola e libera o acesso.
          </div>
        </div>

        <div className="p-8 sm:p-10">
          <form action={action} className="space-y-4">
            <p className="text-xs font-bold uppercase tracking-wider text-neutral-400">Dados da escola</p>
            <div>
              <label className="text-sm font-medium text-neutral-700" htmlFor="escola">Nome da escola</label>
              <input id="escola" name="escola" required className={campo} />
              {erro("escola") && <p className="mt-1 text-xs text-red-600">{erro("escola")}</p>}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-sm font-medium text-neutral-700" htmlFor="cidade">Cidade</label>
                <input id="cidade" name="cidade" required className={campo} />
                {erro("cidade") && <p className="mt-1 text-xs text-red-600">{erro("cidade")}</p>}
              </div>
              <div>
                <label className="text-sm font-medium text-neutral-700" htmlFor="telefone">WhatsApp com DDD</label>
                <input id="telefone" name="telefone" type="tel" required placeholder="(88) 9 9999-9999" className={campo} />
                {erro("telefone") && <p className="mt-1 text-xs text-red-600">{erro("telefone")}</p>}
              </div>
            </div>

            <p className="pt-2 text-xs font-bold uppercase tracking-wider text-neutral-400">Quem coordena</p>
            <div>
              <label className="text-sm font-medium text-neutral-700" htmlFor="nome">Seu nome completo</label>
              <input id="nome" name="nome" required className={campo} />
              {erro("nome") && <p className="mt-1 text-xs text-red-600">{erro("nome")}</p>}
            </div>
            <div>
              <label className="text-sm font-medium text-neutral-700" htmlFor="email">E-mail</label>
              <input id="email" name="email" type="email" required className={campo} />
              {erro("email") && <p className="mt-1 text-xs text-red-600">{erro("email")}</p>}
            </div>
            <div>
              <label className="text-sm font-medium text-neutral-700" htmlFor="senha">Senha (8 ou mais, com letra e número)</label>
              <input id="senha" name="senha" type="password" required className={campo} />
              {erro("senha") && <p className="mt-1 text-xs text-red-600">{erro("senha")}</p>}
            </div>

            <label className="flex items-start gap-2 text-xs text-neutral-600">
              <input type="checkbox" name="termos" required className="mt-0.5" />
              <span>
                Li e aceito os{" "}
                <Link href="/termos" target="_blank" className="font-semibold text-[#1e3a5f] underline">Termos de Uso e a Política de Privacidade</Link>.
                A escola é responsável por ter a autorização dos pais ou responsáveis dos alunos.
              </span>
            </label>

            {estado?.mensagem && <p className="text-sm text-red-600">{estado.mensagem}</p>}

            <button type="submit" disabled={pendente}
              className="w-full rounded-xl bg-[#f5a623] py-3 text-sm font-extrabold text-white shadow-sm hover:bg-[#e0951a] disabled:opacity-60">
              {pendente ? "Cadastrando..." : "Cadastrar a escola"}
            </button>
            <p className="text-center text-sm text-neutral-500">
              Já tem conta? <Link href="/login" className="font-semibold text-[#1e3a5f]">Entrar</Link>
            </p>
          </form>
        </div>
      </div>
    </main>
  );
}
