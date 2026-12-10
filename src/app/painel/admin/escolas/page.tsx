import { notFound } from "next/navigation";
import { verificarSessao } from "@/lib/acessoDados";
import { prisma } from "@/lib/prisma";
import { planoEscolaAtivo } from "@/lib/planoEscola";
import { ativarPlanoEscola, desativarPlanoEscola } from "@/app/actions/cadastroEscola";

// Administração → Escolas (etapa 7): o dono ativa o plano de cada escola à mão.
export default async function PaginaAdminEscolas() {
  const sessao = await verificarSessao();
  if (sessao.papel !== "ita_owner" || sessao.colaborador) notFound();

  const escolas = await prisma.escola.findMany({
    orderBy: { criadaEm: "desc" },
    include: {
      assinatura: true,
      usuarios: { select: { id: true, nome: true, email: true, papel: true }, orderBy: { nome: "asc" } },
    },
  });

  return (
    <main className="px-4 pb-12 pt-6 sm:px-8 lg:pt-8">
      <div className="mx-auto max-w-6xl">
        <h1 className="text-3xl font-extrabold text-[#1e3a5f]">Escolas</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Escolas cadastradas no ItaGame. Ative o plano depois de combinar com a escola. O plano vale para a coordenação e
          para todos os professores dela.
        </p>

        {escolas.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-neutral-300 bg-white p-10 text-center text-sm text-neutral-500">
            Nenhuma escola cadastrada ainda. O link de cadastro é itagame.itatecnologiaeducacional.tech/cadastro-escola
          </div>
        ) : (
          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            {escolas.map((e) => {
              const ativa = planoEscolaAtivo(e.assinatura);
              const coord = e.usuarios.filter((u) => u.papel === "escola_admin");
              const profs = e.usuarios.filter((u) => u.papel === "professor").length;
              const fone = (e.telefone ?? "").replace(/\D/g, "");
              return (
                <div key={e.id} className={`rounded-2xl border-l-4 bg-white p-6 shadow-sm ring-1 ring-black/5 ${ativa ? "border-[#27ae60]" : "border-[#f5a623]"}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-lg font-extrabold uppercase text-[#1e3a5f]">{e.nome}</p>
                      <p className="text-sm text-neutral-500">{e.cidade ?? "cidade não informada"} · cadastrada em {e.criadaEm.toLocaleDateString("pt-BR")}</p>
                    </div>
                    <span className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${ativa ? "bg-[#dcfce7] text-[#15803d]" : "bg-[#fef3c7] text-[#a16207]"}`}>
                      {ativa ? `Ativa até ${e.assinatura!.validade!.toLocaleDateString("pt-BR")}` : "Aguardando ativação"}
                    </span>
                  </div>
                  <div className="mt-3 space-y-1 text-sm text-neutral-600">
                    {coord.map((c) => <p key={c.id}>👤 {c.nome} · {c.email}</p>)}
                    <p>👩‍🏫 {profs} professor(es) · {e.termosAceitosEm ? `termos aceitos em ${e.termosAceitosEm.toLocaleDateString("pt-BR")}` : "termos não registrados"}</p>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {fone && (
                      <a href={`https://wa.me/${fone.length <= 11 ? "55" + fone : fone}`} target="_blank" rel="noopener noreferrer"
                        className="rounded-lg bg-[#27ae60] px-3 py-2 text-xs font-bold text-white">💬 WhatsApp</a>
                    )}
                    {[1, 6, 12].map((m) => (
                      <form key={m} action={ativarPlanoEscola.bind(null, e.id, m)}>
                        <button className="rounded-lg bg-[#1e3a5f] px-3 py-2 text-xs font-bold text-white hover:bg-[#162d4a]">
                          {ativa ? "+" : "Ativar "}{m} {m === 1 ? "mês" : "meses"}
                        </button>
                      </form>
                    ))}
                    {ativa && (
                      <form action={desativarPlanoEscola.bind(null, e.id)}>
                        <button className="rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-xs font-bold text-[#dc2626]">Desativar</button>
                      </form>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
