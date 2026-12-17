import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirAssinaturaAtiva } from "@/lib/acessoDados";
import { prisma } from "@/lib/prisma";
import { BotoesInscritoAulaAberta } from "./BotoesInscritoAulaAberta";

const PERFIL: Record<string, string> = {
  dono_negocio: "Tem negócio",
  trabalha: "Trabalha",
  professor: "Professor(a)",
  estudante: "Estudante",
  outro: "Outro",
};

function telefone(d: string) {
  return d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
}

// Inscritos da aula aberta (página pública /aula-aberta). Só o dono vê.
export default async function PaginaInscritosAulaAberta() {
  const sessao = await exigirAssinaturaAtiva();
  if (sessao.papel !== "ita_owner") {
    notFound();
  }

  const inscritos = await prisma.inscricaoAulaAberta.findMany({ orderBy: { criadoEm: "desc" } });
  const faltam = inscritos.filter((i) => !i.contatado).length;

  return (
    <main className="min-h-screen bg-[#f0f4f8] px-6 py-10">
      <div className="mx-auto max-w-5xl">
        <Link href="/painel" className="text-sm font-semibold text-[#1e3a5f]">
          ← Voltar ao painel
        </Link>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-neutral-900">🚀 Aula aberta: inscritos</h1>
            <p className="mt-1 text-sm text-neutral-500">
              Quem se inscreveu em{" "}
              <a href="/aula-aberta" target="_blank" className="font-semibold text-[#1e3a5f] underline">
                /aula-aberta
              </a>
              . Chame no WhatsApp e marque quem já recebeu a data.
            </p>
          </div>
          <div className="flex gap-3 text-center">
            <div className="rounded-xl border border-neutral-200 bg-white px-4 py-2">
              <p className="text-lg font-extrabold text-neutral-900">{inscritos.length}</p>
              <p className="text-xs text-neutral-500">inscritos</p>
            </div>
            <div className="rounded-xl border border-neutral-200 bg-white px-4 py-2">
              <p className="text-lg font-extrabold text-[#b45309]">{faltam}</p>
              <p className="text-xs text-neutral-500">falta chamar</p>
            </div>
          </div>
        </div>

        <div className="mt-6 overflow-x-auto rounded-2xl border border-neutral-200 bg-white shadow-sm">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
                <th className="px-4 py-3 font-semibold">Nome</th>
                <th className="px-4 py-3 font-semibold">WhatsApp</th>
                <th className="px-4 py-3 font-semibold">Perfil</th>
                <th className="px-4 py-3 font-semibold">Negócio</th>
                <th className="px-4 py-3 font-semibold">Inscrição</th>
                <th className="px-4 py-3 font-semibold"></th>
              </tr>
            </thead>
            <tbody>
              {inscritos.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-neutral-400">
                    Ninguém se inscreveu ainda. Divulgue o link /aula-aberta.
                  </td>
                </tr>
              )}
              {inscritos.map((i) => {
                const msg = encodeURIComponent(`Olá, ${i.nome.split(" ")[0]}! Aqui é da ITA Tecnologia Educacional, sobre a aula aberta "Faça seu primeiro app com IA hoje".`);
                return (
                  <tr key={i.id} className={`border-b border-neutral-100 ${i.contatado ? "bg-green-50/60" : ""}`}>
                    <td className="px-4 py-3 font-semibold text-neutral-900">{i.nome}</td>
                    <td className="px-4 py-3">
                      <a href={`https://wa.me/55${i.whatsapp}?text=${msg}`} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#00854a] underline">
                        {telefone(i.whatsapp)}
                      </a>
                    </td>
                    <td className="px-4 py-3 text-neutral-600">{PERFIL[i.perfil] ?? i.perfil}</td>
                    <td className="px-4 py-3 text-neutral-600">{i.negocio ?? "-"}</td>
                    <td className="px-4 py-3 text-neutral-500">
                      {i.criadoEm.toLocaleDateString("pt-BR", { timeZone: "America/Fortaleza" })}
                    </td>
                    <td className="px-4 py-3">
                      <BotoesInscritoAulaAberta id={i.id} contatado={i.contatado} nome={i.nome} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
