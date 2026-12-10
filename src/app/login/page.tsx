"use client";

import { Suspense, useActionState, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { entrar } from "@/app/actions/autenticacao";

// Tela de login no mesmo modelo da tela de entrada da plataforma ITA (10/12/2026):
// painel da marca à esquerda e formulário à direita.

const URL_SALA = "https://salaalunosconectados.itatecnologiaeducacional.tech";

export default function PaginaLogin() {
  return (
    <Suspense>
      <FormularioLogin />
    </Suspense>
  );
}

function FormularioLogin() {
  const [estado, action, pendente] = useActionState(entrar, undefined);
  const parametros = useSearchParams();
  const proximo = parametros.get("next") ?? "";
  const redefinida = parametros.get("redefinida") === "1";
  const [verSenha, setVerSenha] = useState(false);
  const linkCadastro = proximo ? `/cadastro?next=${encodeURIComponent(proximo)}` : "/cadastro";

  return (
    <main className="lg-pagina">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@700;900&family=Exo+2:wght@400;600;700;900&display=swap');
        @keyframes lgPulso { 0%,100%{opacity:1} 50%{opacity:.25} }
        @keyframes lgBrilho { 0%,100%{box-shadow:0 0 22px rgba(29,78,216,.4),0 4px 16px rgba(0,0,0,.25)} 50%{box-shadow:0 0 42px rgba(29,78,216,.7),0 4px 16px rgba(0,0,0,.25)} }
        @keyframes lgSobe { from{opacity:0;transform:translateY(18px)} to{opacity:1;transform:translateY(0)} }
        .lg-pagina{min-height:100vh;width:100%;display:grid;grid-template-columns:1fr 480px;font-family:'Exo 2',sans-serif;background:#fff}
        .lg-esq{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:38px;padding:60px 8%;
          background:linear-gradient(160deg,#f0f4ff 0%,#f7f9ff 50%,#f0fdf4 100%);
          background-image:radial-gradient(rgba(29,78,216,.07) 1px,transparent 1px);background-size:26px 26px;
          border-right:1px solid rgba(29,78,216,.1);position:relative;overflow:hidden}
        .lg-icone{width:104px;height:104px;border-radius:24px;background:linear-gradient(135deg,#1d4ed8,#1e40af);
          display:flex;align-items:center;justify-content:center;font-size:54px;animation:lgBrilho 2.8s ease-in-out infinite}
        .lg-orb{font-family:'Orbitron',sans-serif}
        .lg-ita{font-weight:900;font-size:clamp(26px,3vw,38px);color:#1d4ed8;letter-spacing:4px;text-shadow:0 0 22px rgba(29,78,216,.55)}
        .lg-edu{font-weight:700;font-size:clamp(12px,1.2vw,15px);color:#111827;letter-spacing:9px}
        .lg-marca{font-weight:900;font-size:clamp(34px,4.6vw,58px);letter-spacing:2px;line-height:1}
        .lg-azul{color:#1d4ed8;text-shadow:0 0 18px rgba(29,78,216,.6)}
        .lg-verde{color:#22c55e;text-shadow:0 0 18px rgba(34,197,94,.6)}
        .lg-selo{display:inline-flex;align-items:center;gap:10px;background:#1d4ed8;border-radius:30px;padding:11px 24px;
          color:#fff;font-weight:700;box-shadow:0 4px 16px rgba(29,78,216,.3)}
        .lg-ponto{width:9px;height:9px;border-radius:50%;background:#22c55e;box-shadow:0 0 8px #22c55e;animation:lgPulso 1.4s infinite}
        .lg-dir{display:flex;align-items:center;justify-content:center;padding:40px 36px;background:#fff}
        .lg-caixa{width:100%;max-width:380px;animation:lgSobe .5s ease both}
        .lg-rotulo{display:block;font-size:12px;font-weight:700;color:#374151;letter-spacing:2px;text-transform:uppercase;margin-bottom:7px}
        .lg-campo{position:relative}
        .lg-campo span.ic{position:absolute;left:14px;top:50%;transform:translateY(-50%);font-size:15px;pointer-events:none}
        .lg-input{width:100%;height:50px;padding:0 44px 0 42px;background:#f9fafb;border:1.5px solid #e5e7eb;border-radius:12px;
          font-family:'Exo 2',sans-serif;font-size:15px;color:#111827;outline:none;transition:.2s}
        .lg-input:focus{border-color:#1d4ed8;background:#fff;box-shadow:0 0 0 4px rgba(29,78,216,.1)}
        .lg-botao{width:100%;height:52px;border:none;border-radius:12px;cursor:pointer;color:#fff;font-family:'Orbitron',sans-serif;
          font-weight:700;font-size:14px;letter-spacing:2px;background:linear-gradient(135deg,#1d4ed8,#1e40af);
          box-shadow:0 6px 20px rgba(29,78,216,.35);transition:.2s}
        .lg-botao:hover{transform:translateY(-1px);box-shadow:0 10px 26px rgba(29,78,216,.45)}
        .lg-botao:disabled{opacity:.6;cursor:default;transform:none}
        .lg-sec{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:50px;border-radius:12px;
          border:1.5px solid rgba(29,78,216,.35);color:#1d4ed8;font-weight:700;font-size:15px;transition:.2s}
        .lg-sec:hover{background:#eff4ff}
        .lg-divisor{display:flex;align-items:center;gap:12px;margin:26px 0 14px;font-size:11px;font-weight:700;letter-spacing:3px;color:#111827}
        .lg-divisor::before,.lg-divisor::after{content:'';flex:1;height:1px;background:#e5e7eb}
        .lg-rapido{display:grid;grid-template-columns:1fr 1fr;gap:12px}
        .lg-cartao{display:flex;flex-direction:column;align-items:center;gap:3px;padding:14px 8px;border:1.5px solid #eef0f4;border-radius:14px;
          background:#fafbff;text-align:center;transition:.2s;cursor:pointer}
        .lg-cartao:hover{border-color:#1d4ed8;background:#fff;transform:translateY(-2px);box-shadow:0 6px 18px rgba(29,78,216,.12)}
        .lg-cartao b{color:#1d4ed8;font-size:15px}
        .lg-cartao small{color:#4b5563;font-size:12px}
        @media (max-width:900px){.lg-pagina{grid-template-columns:1fr}.lg-esq{padding:40px 6%;gap:22px}.lg-icone{width:76px;height:76px;font-size:40px}}
      `}</style>

      {/* Lado da marca */}
      <section className="lg-esq">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="lg-icone">🎓</div>
          <p className="lg-orb lg-ita mt-3">ITA TECNOLOGIA</p>
          <p className="lg-orb lg-edu">EDUCACIONAL</p>
        </div>
        <div className="text-center">
          <p className="lg-orb lg-marca">
            <span className="lg-azul">Ita</span>
            <span className="lg-verde">GameficaEdu</span>
          </p>
          <p className="mt-4 text-[clamp(15px,1.6vw,21px)] font-bold leading-relaxed">
            <span className="text-[#1d4ed8]">Inteligência artificial e gamificação</span>
            <br />
            <span className="text-[#16a34a]">para a escola alcançar melhores resultados</span>
          </p>
        </div>
        <div className="flex max-w-lg flex-wrap justify-center gap-2">
          {["✨ Atividades com IA", "📡 Sala ao vivo", "✍️ Correção de redação", "🧮 Geradores", "🎯 SPAECE e BNCC"].map((t) => (
            <span key={t} className="rounded-full border border-[#1d4ed8]/15 bg-white/80 px-3 py-1.5 text-xs font-semibold text-[#1e3a8a] shadow-sm">
              {t}
            </span>
          ))}
        </div>
        <span className="lg-selo">
          <span className="lg-ponto" />
          <span>Plataforma ITA · IA + Gamificação</span>
        </span>
      </section>

      {/* Formulário */}
      <section className="lg-dir">
        <div className="lg-caixa">
          <div className="mb-7 text-center">
            <h1 className="lg-orb text-[22px] font-black text-[#1e1b4b]">Bem-vindo de volta</h1>
            <p className="mt-2 text-sm text-[#111827]">Entre com seu e-mail e senha para acessar o painel</p>
          </div>

          {redefinida && (
            <p className="mb-4 rounded-xl bg-[#22c55e]/10 p-3 text-sm font-semibold text-[#15803d]">
              Senha redefinida! Já pode entrar com a senha nova.
            </p>
          )}

          <form action={action} className="space-y-4">
            <input type="hidden" name="proximo" value={proximo} />
            <div>
              <label htmlFor="email" className="lg-rotulo">E-mail</label>
              <div className="lg-campo">
                <span className="ic">✉️</span>
                <input id="email" name="email" type="email" required placeholder="seu@email.com" className="lg-input" />
              </div>
              {estado?.erros?.email && <p className="mt-1 text-xs text-red-600">{estado.erros.email[0]}</p>}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="senha" className="lg-rotulo">Senha</label>
                <Link href="/esqueci-senha" className="mb-[7px] text-xs font-bold text-[#1d4ed8] hover:underline">
                  Esqueceu a senha?
                </Link>
              </div>
              <div className="lg-campo">
                <span className="ic">🔑</span>
                <input
                  id="senha"
                  name="senha"
                  type={verSenha ? "text" : "password"}
                  required
                  placeholder="••••••••"
                  className="lg-input"
                />
                <button
                  type="button"
                  onClick={() => setVerSenha(!verSenha)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-lg"
                  aria-label={verSenha ? "Esconder senha" : "Mostrar senha"}
                >
                  {verSenha ? "🙈" : "👁️"}
                </button>
              </div>
            </div>

            {estado?.mensagem && <p className="text-sm font-semibold text-red-600">{estado.mensagem}</p>}

            <button type="submit" disabled={pendente} className="lg-botao">
              {pendente ? "ENTRANDO..." : "→ ENTRAR NO SISTEMA"}
            </button>
            <Link href={linkCadastro} className="lg-sec">
              🏫 Criar conta · ver planos
            </Link>
          </form>

          <div className="lg-divisor">ACESSO RÁPIDO</div>
          <div className="lg-rapido">
            <button type="button" className="lg-cartao" onClick={() => document.getElementById("email")?.focus()}>
              <span className="text-xl">🧑‍🏫</span>
              <b>Professor</b>
              <small>entrar com e-mail</small>
            </button>
            <a href={URL_SALA} target="_blank" rel="noopener noreferrer" className="lg-cartao">
              <span className="text-xl">🎓</span>
              <b>Aluno</b>
              <small>Sala Alunos Conectados</small>
            </a>
            <Link href="/#planos" className="lg-cartao">
              <span className="text-xl">👑</span>
              <b>Planos</b>
              <small>Pro mensal e anual</small>
            </Link>
            <Link href="/cadastro-escola" className="lg-cartao">
              <span className="text-xl">🏫</span>
              <b>Escolas</b>
              <small>cadastre a sua escola</small>
            </Link>
          </div>

          <p className="mt-8 text-center text-[11px] tracking-wide text-[#111827]">
            © {new Date().getFullYear()} ITA Tecnologia Educacional · Sistema Inteligente de Educação
          </p>
        </div>
      </section>
    </main>
  );
}
