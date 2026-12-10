import Link from "next/link";
import { redirect } from "next/navigation";
import { verificarSessao } from "@/lib/acessoDados";
import { prisma } from "@/lib/prisma";
import { planoEscolaAtivo } from "@/lib/planoEscola";

const WHATSAPP_ITA = "5588988411890";

// Escola cadastrada, esperando o dono da plataforma ativar o plano (etapa 7).
export default async function PaginaEscolaAguardando() {
  const sessao = await verificarSessao();
  const usuario = await prisma.usuario.findUnique({
    where: { id: sessao.userId },
    select: { papel: true, nome: true, escola: { select: { nome: true, cidade: true, assinatura: true } } },
  });
  if (!usuario?.escola || usuario.papel !== "escola_admin") redirect("/painel");
  const { escola } = usuario;
  if (planoEscolaAtivo(escola.assinatura)) redirect("/painel/escola");

  const venceu = escola.assinatura?.validade && escola.assinatura.validade <= new Date();
  const texto = encodeURIComponent(
    `Olá! Sou ${usuario.nome}, da escola ${escola.nome}${escola.cidade ? ` (${escola.cidade})` : ""}. Cadastrei a escola no ItaGame e quero ${venceu ? "renovar" : "ativar"} o plano.`
  );

  return (
    <main className="px-4 pb-12 pt-6 sm:px-8 lg:pt-8">
      <div className="mx-auto max-w-2xl">
        <div className="overflow-hidden rounded-2xl bg-white shadow-md ring-1 ring-black/5">
          <div className="h-2.5 bg-gradient-to-r from-[#1e3a5f] to-[#f5a623]" />
          <div className="p-8 text-center">
            <p className="text-5xl">{venceu ? "⏰" : "🏫"}</p>
            <h1 className="mt-3 text-2xl font-extrabold text-[#1e3a5f]">{escola.nome}</h1>
            <p className="mt-2 text-justify text-neutral-600">
              {venceu
                ? "O plano da escola venceu. Fale com a equipe da ITA para renovar e liberar de novo o acesso da coordenação e dos professores."
                : "Recebemos o cadastro da escola. Agora falta ativar o plano: chame a equipe da ITA no WhatsApp, combine o plano da escola e o acesso é liberado no mesmo dia."}
            </p>
            <a href={`https://wa.me/${WHATSAPP_ITA}?text=${texto}`} target="_blank" rel="noopener noreferrer"
              className="mt-6 inline-block rounded-xl bg-[#27ae60] px-6 py-3 text-sm font-extrabold text-white shadow-sm hover:brightness-110">
              💬 Falar com a ITA no WhatsApp
            </a>
            <p className="mt-4 text-xs text-neutral-400">Depois da ativação, é só atualizar esta página.</p>
            <Link href="/termos" className="mt-2 inline-block text-xs text-[#1e3a5f] underline">Termos de Uso e Política de Privacidade</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
