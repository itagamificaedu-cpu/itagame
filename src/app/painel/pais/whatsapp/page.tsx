import Link from "next/link";
import { exigirAssinaturaAtiva } from "@/lib/acessoDados";
import { prisma } from "@/lib/prisma";
import { inicioFilaWhatsapp, linkWhatsapp, textoWhatsapp, turmasDoBoletim, whatsappAutomaticoLigado } from "@/lib/pais";
import { BotaoWhats } from "./BotaoWhats";

// Avisos que ainda não foram pelo WhatsApp (18/12/2026). Enquanto o número oficial não
// estiver aprovado na Meta, o professor manda em 1 clique: abre a conversa já escrita.
// A mensagem só chama para o portal; o detalhe da ocorrência fica no portal, com senha.
export default async function PaginaWhatsPais() {
  const sessao = await exigirAssinaturaAtiva();
  const turmas = await turmasDoBoletim(sessao);
  const alunos = await prisma.aluno.findMany({ where: { turmaId: { in: turmas.map((t) => t.id) } }, select: { id: true } });
  const avisos = await prisma.notificacao.findMany({
    where: { alunoId: { in: alunos.map((a) => a.id) }, whatsapp: "pendente", criadaEm: { gte: inicioFilaWhatsapp() } },
    orderBy: { criadaEm: "desc" },
    take: 200,
    select: { id: true, titulo: true, criadaEm: true, lidaEm: true, alunoId: true, responsavel: { select: { nome: true, whatsapp: true } } },
  });
  const nomes = new Map((await prisma.aluno.findMany({ where: { id: { in: avisos.map((a) => a.alunoId!).filter(Boolean) } }, select: { id: true, nome: true } })).map((a) => [a.id, a.nome]));

  return (
    <main className="px-4 pb-12 pt-6 sm:px-8 lg:pt-8">
      <div className="mx-auto max-w-4xl">
        <Link href="/painel/pais" className="text-sm font-semibold text-[#1e3a5f] hover:underline">← Boletim e Pais</Link>
        <h1 className="mt-1 text-2xl font-extrabold text-[#1e3a5f]">📲 Avisos no WhatsApp</h1>
        <p className="max-w-3xl text-justify text-sm text-neutral-500">
          {whatsappAutomaticoLigado()
            ? "O envio automático está ligado. Aqui ficam só os que falharam."
            : "Clique em Mandar: abre o WhatsApp com a mensagem pronta para o responsável. Depois de enviar, o aviso sai desta lista. A mensagem só chama para o Portal dos Pais, sem contar o que aconteceu."}
        </p>
        {avisos.length === 0 && <p className="mt-6 rounded-xl bg-white p-8 text-center text-neutral-500">Nenhum aviso esperando. ✅</p>}
        <ul className="mt-4 space-y-2">
          {avisos.map((a) => {
            const aluno = nomes.get(a.alunoId ?? "") ?? "";
            const link = linkWhatsapp(a.responsavel.whatsapp, textoWhatsapp(aluno, a.titulo.replace(/^\S+\s/, "")));
            return (
              <li key={a.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-white p-3 shadow-sm">
                <span className="min-w-0 flex-1 text-sm">
                  <b className="text-[#1e3a5f]">{a.responsavel.nome}</b> · {aluno}
                  <span className="block text-xs text-neutral-500">{a.titulo} · {a.criadaEm.toLocaleDateString("pt-BR")}{a.lidaEm ? " · ✔️ já leu no portal" : ""}</span>
                </span>
                {link ? <BotaoWhats id={a.id} link={link} /> : <span className="text-xs text-neutral-400">sem WhatsApp</span>}
              </li>
            );
          })}
        </ul>
      </div>
    </main>
  );
}
